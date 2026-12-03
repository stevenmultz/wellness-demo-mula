"use client";

import { useState } from "react";
import { parseWorkoutOptionGroups } from "@/wellness/utils/json";
import { getWibDayOfWeek } from "@/wellness/utils/timezone";
import { computeTrainingDayRatio, ratePercentageScore } from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FillDumbbellIcon } from "../../sharedFillIcons";
import {
  checkedList,
  isMovementChecked,
  movementNames,
  splitActivities,
  type PlanDay,
} from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay, formatMetricDate } from "./metricShared";

// ─── 3. Training Ratio & Widget (Decoupled from Sleep/Water; WIB Weekday Safe) ─
export type TrainingStatus = "full" | "partial" | "rest" | "skipped" | "pending" | "future";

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
  const dayHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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

  return (
    <FlippableMetricCard
      title="Training"
      periodLabel="/ mo"
      icon={<FillDumbbellIcon />}
      status={trainingStatus}
      frontClassName="space-y-3.5"
      onClick={onClick}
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

        {/* 5 Distinct Grey Variants (None matching widget bg #ececea):
            1. More Light Grey (#fcfcfb) -> Future / Upcoming
            2. Light Grey (#d4d4d8)      -> Skipped
            3. Grey (#a1a1aa)            -> Rest Day
            4. Dark Grey (#52525b)       -> Partial Workout
            5. More Dark Grey (#18181b)  -> Full Workout
        */}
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
                  className="aspect-square rounded-md sm:rounded-lg bg-transparent"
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
                className={`aspect-square rounded-md sm:rounded-lg flex items-center justify-center transition-all cursor-pointer relative ${
                  isSelected
                    ? "ring-2 ring-zinc-950 dark:ring-white ring-offset-1 ring-offset-[#ececea] dark:ring-offset-zinc-900 "
                    : ""
                }${
                  isToday && !isSelected
                    ? "outline outline-1 outline-zinc-900/50 dark:outline-white/50 "
                    : ""
                }${
                  status === "full"
                    ? "bg-[#18181b] dark:bg-white text-white dark:text-zinc-950"
                    : status === "partial"
                    ? "bg-[#52525b] dark:bg-zinc-300 text-white dark:text-zinc-950"
                    : status === "rest"
                    ? "bg-[#a1a1aa] dark:bg-zinc-500"
                    : status === "skipped"
                    ? "bg-[#d4d4d8] dark:bg-zinc-700"
                    : "bg-[#fcfcfb] dark:bg-zinc-800/60"
                }`}
              />
            );
          })}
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
            className="w-full rounded-xl bg-white/90 dark:bg-white/[0.08] px-3.5 py-2.5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-xs font-mono text-zinc-900 dark:text-white animate-in fade-in duration-150 cursor-pointer hover:bg-white dark:hover:bg-white/15 transition mt-1"
          >
            <span className="font-medium text-zinc-600 dark:text-zinc-300">
              {formatMetricDate(
                selectedDay.unlockDate,
                selectedDay.dayNumber,
                currentDayNumber
              )}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/10 font-semibold text-zinc-950 dark:text-white">
              {getDayCompletionFraction(selectedDay)}
            </span>
          </button>
        )}
      </div>
    </FlippableMetricCard>
  );
}
