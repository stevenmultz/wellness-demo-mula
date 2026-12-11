"use client";

import { useState } from "react";
import { parseWorkoutOptionGroups } from "@/wellness/utils/json";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import { getWibDayOfWeek } from "@/wellness/utils/timezone";
import { computeTrainingDayRatio } from "@/wellness/utils/wellness-metrics";
import {
  calcSleepMins,
  checkedList,
  isMovementChecked,
  movementNames,
  splitActivities,
  type PlanDay,
} from "../myPlanUtils";
import { FlippableMetricCard, formatMetricDate } from "./metricShared";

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
  currentDayNumber,
  onClick,
}: {
  days: PlanDay[];
  pct?: number;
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

  const getDayMetrics = (d: PlanDay) => {
    const sleepMins =
      calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime) ||
      d.userProgress?.sleepDurationMinutes ||
      0;
    const waterMl = d.userProgress?.waterMl ?? 0;
    const calories =
      (d.userProgress?.caloriesKcal ?? 0) > 0
        ? d.userProgress!.caloriesKcal!
        : extractNutritionFromMealNotes(d.userProgress?.mealNotes).calories;
    const steps = d.userProgress?.stepsCount ?? 0;
    const filledCount =
      (sleepMins > 0 ? 1 : 0) +
      (waterMl > 0 ? 1 : 0) +
      (calories > 0 ? 1 : 0) +
      (steps > 0 ? 1 : 0);
    return { sleepMins, waterMl, calories, steps, filledCount };
  };

  // Keep unused imports referenced if needed by exported helpers
  void checkedList;
  void isMovementChecked;
  void movementNames;
  void splitActivities;

  const currentMonthTitle = new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const loggedDaysUpToToday = sortedDays.filter((d) => d.dayNumber <= todayDayNum);
  const sleepSamples = loggedDaysUpToToday
    .map((d) => getDayMetrics(d).sleepMins)
    .filter((v) => v > 0);
  const waterSamples = loggedDaysUpToToday
    .map((d) => getDayMetrics(d).waterMl)
    .filter((v) => v > 0);
  const calorieSamples = loggedDaysUpToToday
    .map((d) => getDayMetrics(d).calories)
    .filter((v) => v > 0);
  const stepsSamples = loggedDaysUpToToday
    .map((d) => getDayMetrics(d).steps)
    .filter((v) => v > 0);

  const selectedMetrics = selectedDay ? getDayMetrics(selectedDay) : null;

  const sleepDisplay = (() => {
    const mins = selectedMetrics
      ? selectedMetrics.sleepMins
      : sleepSamples.length === 0
        ? 0
        : Math.round(sleepSamples.reduce((a, b) => a + b, 0) / sleepSamples.length);
    return { h: String(Math.floor(mins / 60)), m: String(mins % 60) };
  })();

  const waterDisplay = (() => {
    const ml = selectedMetrics
      ? selectedMetrics.waterMl
      : waterSamples.length === 0
        ? 0
        : Math.round(waterSamples.reduce((a, b) => a + b, 0) / waterSamples.length);
    return ml >= 1000
      ? { val: (ml / 1000).toFixed(1), unit: "L" }
      : { val: String(ml), unit: "ml" };
  })();

  const calorieVal = (() => {
    const kcal = selectedMetrics
      ? selectedMetrics.calories
      : calorieSamples.length === 0
        ? 0
        : Math.round(calorieSamples.reduce((a, b) => a + b, 0) / calorieSamples.length);
    return kcal.toLocaleString();
  })();

  const stepsVal = (() => {
    const s = selectedMetrics
      ? selectedMetrics.steps
      : stepsSamples.length === 0
        ? 0
        : Math.round(stepsSamples.reduce((a, b) => a + b, 0) / stepsSamples.length);
    return s.toLocaleString();
  })();

  return (
    <FlippableMetricCard
      title={currentMonthTitle}
      periodLabel={
        selectedDay
          ? formatMetricDate(
              selectedDay.unlockDate,
              selectedDay.dayNumber,
              currentDayNumber
            )
          : undefined
      }
      frontClassName="space-y-3.5"
      onClick={onClick}
      hideArrow
    >

      {/* 7-Column Grid (Sun to Sat) */}
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-mono text-zinc-400 dark:text-zinc-500 text-center">
          {dayHeaders.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        {/* Light Theme: Empty=White, Full=Black. Dark Theme: Empty=Black, Full=White */}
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

            const { filledCount } = getDayMetrics(d);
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
                className={`calendar-day-cell aspect-square flex items-center justify-center transition-all cursor-pointer relative ${
                  isSelected
                    ? "ring-2 ring-zinc-950 dark:ring-white ring-offset-1 ring-offset-[#FAFAFA] dark:ring-offset-[#08090b]"
                    : ""
                } ${
                  isToday && !isSelected
                    ? "outline outline-1 outline-zinc-950/50 dark:outline-white/70"
                    : ""
                } ${
                  filledCount === 4
                    ? "bg-zinc-950 dark:bg-white"
                    : filledCount > 0
                      ? "bg-zinc-300 dark:bg-zinc-600"
                      : "bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-white/25"
                }`}
              />
            );
          })}
        </div>

        {/* Monthly Avg (default) OR Selected Day Values */}
        <div className="mt-4 pt-5 border-t border-zinc-200/70 dark:border-white/10 grid grid-cols-2 gap-x-6 gap-y-5">
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              {selectedDay ? "SLEEP" : "SLEEP AVG"}
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="inline-flex items-baseline gap-0.5">
                <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                  {sleepDisplay.h}
                </span>
                <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                  h
                </span>
              </span>
              <span className="inline-flex items-baseline gap-0.5">
                <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                  {sleepDisplay.m}
                </span>
                <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                  m
                </span>
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              {selectedDay ? "WATER" : "WATER AVG"}
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {waterDisplay.val}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                {waterDisplay.unit}
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              {selectedDay ? "CALORIE" : "CALORIE AVG"}
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {calorieVal}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                kcal
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              {selectedDay ? "STEPS" : "STEPS AVG"}
            </span>
            <div className="flex items-baseline gap-0.5 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                {stepsVal}
              </span>
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                steps
              </span>
            </div>
          </div>
        </div>
      </div>
    </FlippableMetricCard>
  );
}
