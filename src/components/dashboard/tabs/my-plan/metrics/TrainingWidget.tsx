"use client";

import { useState } from "react";
import { parseWorkoutOptionGroups } from "@/wellness/utils/json";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import { getWibDayOfWeek } from "@/wellness/utils/timezone";
import { computeTrainingDayRatio, ratePercentageScore } from "@/wellness/utils/wellness-metrics";
import {
  calcSleepMins,
  checkedList,
  isMovementChecked,
  movementNames,
  splitActivities,
  type PlanDay,
} from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay, formatMetricDate } from "./metricShared";

// ─── 3. Training Ratio & Widget (Decoupled from Sleep/Water; WIB Weekday Safe) ─
export type TrainingStatus ="full" |"partial" |"rest" |"skipped" |"pending" |"future";

export function resolveActiveWorkoutOptionName(d: PlanDay): string | null {
  const groups = parseWorkoutOptionGroups(d.workoutOptions, d.videoChecklist);
  return d.userProgress?.selectedWorkout || groups[0]?.optionName || null;
}

export function getTrainingDayStatus(
  d: PlanDay,
  currentDayNumber?: number
): TrainingStatus {
  const isFuture =
    Boolean(
      currentDayNumber &&
        currentDayNumber > 0 &&
        d.dayNumber > currentDayNumber
    ) ||
    (!d.isCalendarUnlocked && !d.isPast2359);

  if (d.dayType !== "TRAINING_DAY") {
    return isFuture ? "future" : "rest";
  }

  const ratio = computeTrainingDayRatio(d);
  if (ratio >= 1) return "full";
  if (ratio > 0) return "partial";
  if (isFuture) return "future";
  // No Morning Penalty: active today before 23:59 WIB cutoff is pending, never skipped
  if (currentDayNumber && d.dayNumber === currentDayNumber && !d.isPast2359) {
    return "pending";
  }
  return "skipped";
}

export function TrainingWidget({
  days,
  pct,
  currentDayNumber,
  deltaPct = 0,
  hasData = true,
  onClick,
}: {
  days: PlanDay[];
  pct: number;
  currentDayNumber?: number;
  deltaPct?: number;
  hasData?: boolean;
  onClick?: () => void;
}) {
  const [selectedDayNum, setSelectedDayNum] = useState<number | null>(null);
  const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);
  const selectedDay =
    sortedDays.find((d) => d.dayNumber === selectedDayNum) || null;

  const todayDayNum =
    typeof currentDayNumber === "number" && Number.isFinite(currentDayNumber)
      ? currentDayNumber
      : 1;

  // 7 columns: Sun to Sat strictly aligned to WIB (UTC+7)
  const dayHeaders = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const firstDay = sortedDays[0];
  const startDayOfWeek = firstDay?.unlockDate ? getWibDayOfWeek(firstDay.unlockDate) : 0;
  const totalSlots = Math.max(
    7,
    Math.ceil((startDayOfWeek + sortedDays.length) / 7) * 7
  );

  const getDayCompletionFraction = (d: PlanDay): string => {
    const status = getTrainingDayStatus(d, currentDayNumber);

    if (status === "future") {
      return "-";
    }

    if (typeof d.globalTrainingScheduled === "number") {
      if (d.globalTrainingScheduled <= 0) return "Rest";
      const completed = Math.max(
        0,
        Math.min(d.globalTrainingScheduled, d.globalTrainingCompleted ?? 0)
      );
      return `${completed}/${d.globalTrainingScheduled} Training`;
    }

    if (d.dayType === "TRAINING_DAY") {
      const acts = movementNames(d);
      if (acts.length > 0) {
        const checks = checkedList(d, undefined);
        const activeOptionName = resolveActiveWorkoutOptionName(d);
        const done = d.userProgress?.isCompleted
          ? acts.length
          : acts.filter((name) =>
              isMovementChecked(checks, activeOptionName, name)
            ).length;
        return `${done}/${acts.length} Training`;
      }
      const done = status === "full" || status === "partial" ? 1 : 0;
      return `${done}/1 Training`;
    }

    if (d.dayType === "REST_DAY") {
      const acts = splitActivities(d.restInstructions);
      if (acts.length > 0) {
        const checks = checkedList(d, undefined);
        const done = d.userProgress?.isCompleted
          ? acts.length
          : acts.filter((name) => isMovementChecked(checks, null, name)).length;
        return `${done}/${acts.length} Rest`;
      }
      const done =
        d.userProgress?.isCompleted ||
        (d.userProgress?.workoutNotes && d.userProgress.workoutNotes !== "SKIPPED")
          ? 1
          : 0;
      return `${done}/1 Rest`;
    }

    // CONNECT_DAY / MEETUP_DAY
    const done =
      d.userProgress?.isCompleted ||
      (d.userProgress?.eventFeedback && d.userProgress.eventFeedback !== "SKIPPED")
        ? 1
        : 0;
    return `${done}/1 Connect`;
  };

  const trainingStatus = ratePercentageScore(pct, hasData);
  const currentMonthTitle = new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const loggedDaysUpToToday = sortedDays.filter((d) => d.dayNumber <= todayDayNum);
  const sleepSamples = loggedDaysUpToToday
    .map((d) => calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime) || d.userProgress?.sleepDurationMinutes || 0)
    .filter((v) => v > 0);
  const waterSamples = loggedDaysUpToToday
    .map((d) => d.userProgress?.waterMl ?? 0)
    .filter((v) => v > 0);
  const calorieSamples = loggedDaysUpToToday
    .map((d) =>
      (d.userProgress?.caloriesKcal ?? 0) > 0
        ? d.userProgress!.caloriesKcal!
        : extractNutritionFromMealNotes(d.userProgress?.mealNotes).calories
    )
    .filter((v) => v > 0);
  const stepsSamples = loggedDaysUpToToday
    .map((d) => d.userProgress?.stepsCount ?? 0)
    .filter((v) => v > 0);

  const avgSleepParts = (() => {
    if (sleepSamples.length === 0) return { h: "0", m: "0" };
    const avgMins = Math.round(sleepSamples.reduce((a, b) => a + b, 0) / sleepSamples.length);
    return { h: String(Math.floor(avgMins / 60)), m: String(avgMins % 60) };
  })();
  const avgWaterParts = (() => {
    if (waterSamples.length === 0) return { val: "0", unit: "ml" };
    const avgMl = Math.round(waterSamples.reduce((a, b) => a + b, 0) / waterSamples.length);
    return avgMl >= 1000
      ? { val: (avgMl / 1000).toFixed(1), unit: "L" }
      : { val: String(avgMl), unit: "ml" };
  })();
  const avgCalorieVal =
    calorieSamples.length === 0
      ? "0"
      : Math.round(calorieSamples.reduce((a, b) => a + b, 0) / calorieSamples.length).toLocaleString();
  const avgStepsVal =
    stepsSamples.length === 0
      ? "0"
      : Math.round(stepsSamples.reduce((a, b) => a + b, 0) / stepsSamples.length).toLocaleString();

  return (
    <FlippableMetricCard
      title={currentMonthTitle}
      status={trainingStatus}
      frontClassName="space-y-3.5"
      onClick={onClick}
      hideArrow
      valueSlot={
        <MetricValueDisplay
          value={hasData ? String(pct) : "—"}
          unit={hasData ? "%" : undefined}
          delta={deltaPct}
          deltaUnit="%"
          showDelta={hasData}
        />
      }
    >

      {/* 7-Column Grid (Sun to Sat) */}
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-mono text-zinc-400 dark:text-zinc-500 text-center">
          {dayHeaders.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        {/* Non-training days: solid black. Training days: grey / black with white border */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: totalSlots }, (_, i) => {
            const dayIndex = i - startDayOfWeek;
            const d =
              dayIndex >= 0 && dayIndex < sortedDays.length
                ? sortedDays[dayIndex]
                : undefined;

            if (!d) {
              return (
                <div
                  key={`slot-${i}`}
                  className="aspect-square bg-transparent"
                />
              );
            }

            const status = getTrainingDayStatus(d, currentDayNumber);
            const isSelected = selectedDayNum === d.dayNumber;
            const isToday = d.dayNumber === todayDayNum;

            return (
              <button
                key={d.dayNumber}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDayNum((prev) =>
                    prev === d.dayNumber ? null : d.dayNumber
                  );
                }}
                aria-label={`Day ${d.dayNumber}`}
                className={`aspect-square flex items-center justify-center transition-all cursor-pointer relative ${
                  isSelected
                    ? "ring-2 ring-white ring-offset-1 ring-offset-[#08090b]"
                    : ""
                }${
                  isToday && !isSelected
                    ? "outline outline-1 outline-white/70"
                    : ""
                }${
                  status === "full"
                    ? "bg-zinc-400 dark:bg-zinc-400 ring-1 ring-white text-zinc-950"
                    : status === "partial"
                      ? "bg-zinc-600 dark:bg-zinc-600 ring-1 ring-white/80 text-white"
                      : status === "pending" || status === "skipped"
                        ? "bg-[#09090b] dark:bg-[#09090b] ring-1 ring-white/85 text-white"
                        : "bg-[#09090b] dark:bg-[#09090b]"
                }`}
              />
            );
          })}
        </div>

        {/* Monthly Averages: Sleep, Water, Calorie, Steps */}
        <div className="pt-3 border-t border-zinc-200/70 dark:border-white/10 grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              SLEEP AVG
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="inline-flex items-baseline gap-0.5">
                <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                  {avgSleepParts.h}
                </span>
                <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                  h
                </span>
              </span>
              <span className="inline-flex items-baseline gap-0.5">
                <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                  {avgSleepParts.m}
                </span>
                <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                  m
                </span>
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              WATER AVG
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {avgWaterParts.val}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                {avgWaterParts.unit}
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              CALORIE AVG
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {avgCalorieVal}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                kcal
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              STEPS AVG
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {avgStepsVal}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                steps
              </span>
            </div>
          </div>
        </div>

        {/* Clean separated detail bar on click — click to dismiss */}
        {selectedDay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedDayNum(null);
            }}
            title="Click to dismiss"
            className="w-full bg-white/90 dark:bg-white/[0.08] px-3.5 py-2.5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-xs font-mono text-zinc-900 dark:text-white animate-in fade-in duration-150 cursor-pointer hover:bg-white dark:hover:bg-white/15 transition mt-1"
          >
            <span className="font-medium text-zinc-600 dark:text-zinc-300">
              {formatMetricDate(
                selectedDay.unlockDate,
                selectedDay.dayNumber,
                currentDayNumber
              )}
            </span>
            <span className="px-2 py-0.5 bg-zinc-100 dark:bg-white/10 font-semibold text-zinc-950 dark:text-white">
              {getDayCompletionFraction(selectedDay)}
            </span>
          </button>
        )}
      </div>
    </FlippableMetricCard>
  );
}
