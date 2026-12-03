"use client";

import { useId, useState } from "react";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import {
  buildCalorieTargetBands,
  computeDailyCaloriesSummary,
  computePersonalizedCalorieTarget,
  rateNetCalories,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FillFlameIcon } from "../../sharedFillIcons";
import type { PlanDay } from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay } from "./metricShared";

// ─── Monochrome Rice Bowl Icon (400 kcal per bowl, proportional fill) ────────
function MonochromeRiceBowl({
  fillRatio,
  bowlIndex,
  bowlKcal,
}: {
  fillRatio: number;
  bowlIndex: number;
  bowlKcal: number;
}) {
  const clipId = useId();
  const clamped = Math.max(0, Math.min(1, fillRatio));
  const shapeTop = 4.6;
  const shapeBottom = 23;
  const shapeHeight = shapeBottom - shapeTop;
  const fillH = clamped * shapeHeight;
  const fillY = shapeBottom - fillH;
  const filledKcal = Math.round(clamped * bowlKcal);

  const riceMoundPath = "M5.2 11.1C5.9 7.2 8.7 4.6 12 4.6s6.1 2.6 6.8 6.5H5.2Z";
  const bowlBodyPath =
    "M2.6 12.6h18.8a.8.8 0 0 1 .8.8c0 3.85-2.6 6.85-6.35 7.6v1a1 1 0 0 1-1 1H9.15a1 1 0 0 1-1-1v-1C4.4 20.25 1.8 17.25 1.8 13.4a.8.8 0 0 1 .8-.8Z";

  return (
    <svg
      viewBox="0 0 24 24"
      className="w-6 h-6 sm:w-7 sm:h-7 shrink-0"
      role="img"
      aria-label={`Bowl ${bowlIndex + 1}: ${filledKcal}/${bowlKcal} kcal`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={riceMoundPath} />
          <path d={bowlBodyPath} />
        </clipPath>
      </defs>

      {/* Empty Rice Bowl Silhouette */}
      <path
        d={riceMoundPath}
        fill="currentColor"
        className="text-zinc-300/80 dark:text-white/15"
      />
      <path
        d={bowlBodyPath}
        fill="currentColor"
        className="text-zinc-300/80 dark:text-white/15"
      />

      {/* Monochrome Fill (rises from bottom based on today's calorie intake) */}
      {fillH > 0 && (
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="0"
            y={fillY}
            width="24"
            height={fillH + 1}
            fill="currentColor"
            className="text-zinc-950 dark:text-white transition-all duration-300"
          />
        </g>
      )}
    </svg>
  );
}

// ─── 5. Calories Widget (Personalized Mifflin-St Jeor + Consistent Net Calories) ─
export function CaloriesWidget({
  days,
  currentDayNumber,
  calorieTarget,
  onClick,
}: {
  days: PlanDay[];
  currentDayNumber?: number;
  calorieTarget: ReturnType<typeof computePersonalizedCalorieTarget>;
  onClick?: () => void;
}) {
  const BOWL_COUNT = 5;

  const todayDayNum =
    typeof currentDayNumber === "number" && Number.isFinite(currentDayNumber)
      ? currentDayNumber
      : 1;

  const getDayCalSummary = (d: PlanDay | undefined) => {
    const p = d?.userProgress;
    const foodKcal =
      (p?.caloriesKcal ?? 0) > 0
        ? p!.caloriesKcal!
        : extractNutritionFromMealNotes(p?.mealNotes).calories;
    return computeDailyCaloriesSummary({
      foodKcal,
      stepsCount: p?.stepsCount ?? 0,
      stepsBurnedKcal: p?.stepsBurnedKcal,
      extraWorkouts: p?.extraWorkouts ?? [],
    });
  };

  const elapsedDays = days.filter((d) => d.dayNumber <= todayDayNum);
  const todayDay = elapsedDays.find((d) => d.dayNumber === todayDayNum);
  const todaySummary = getDayCalSummary(todayDay);
  const todayNetKcal = todaySummary.netKcal;

  // Avoid double-deducting movement: when active burn (Steps / Extra Workouts) is subtracted into Net Calories,
  // evaluate Net Calories against the sedentary resting baseline (BMR × 1.2) rather than BMR × 1.375.
  const effectiveTarget =
    todaySummary.totalBurnKcal > 0
      ? buildCalorieTargetBands(
          calorieTarget.restingTargetKcal,
          calorieTarget.restingTargetKcal,
          calorieTarget.isPersonalized
        )
      : calorieTarget;
  const effectiveBowlSizeKcal = Math.max(
    250,
    Math.round(effectiveTarget.targetKcal / BOWL_COUNT)
  );

  // Delta: 30-day average including today − 30-day average before today (matching Training & Sleep)
  const priorLoggedNet = elapsedDays
    .filter((d) => d.dayNumber < todayDayNum)
    .map(getDayCalSummary)
    .filter((s) => s.hasFoodLogged);

  let caloriesDelta: number | undefined;
  if (todaySummary.hasFoodLogged && priorLoggedNet.length >= 1) {
    const prevSum = priorLoggedNet.reduce((acc, s) => acc + s.netKcal, 0);
    const prevAvg = prevSum / priorLoggedNet.length;
    const currentAvg = (prevSum + todayNetKcal) / (priorLoggedNet.length + 1);
    caloriesDelta = Math.round(currentAvg - prevAvg);
  }

  const caloriesStatus = rateNetCalories(
    todayNetKcal,
    todaySummary.hasFoodLogged,
    effectiveTarget
  );

  return (
    <FlippableMetricCard
      title="Calories"
      periodLabel="/ day"
      icon={<FillFlameIcon />}
      status={caloriesStatus}
      frontClassName="space-y-3"
      onClick={onClick}
      valueSlot={
        <MetricValueDisplay
          value={todaySummary.hasFoodLogged ? todayNetKcal.toLocaleString() : "0"}
          unit="kcal"
          delta={caloriesDelta}
          deltaUnit=" kcal"
          showDelta={caloriesDelta !== undefined}
          neutralDelta
        />
      }
    >
      {/* 5 Monochrome Rice Bowls scaled to personalized daily calorie target */}
      <div className="flex items-end justify-between gap-1 pt-1 h-9 sm:h-10">
        {Array.from({ length: BOWL_COUNT }, (_, idx) => {
          const fillRatio =
            (todayNetKcal - idx * effectiveBowlSizeKcal) / effectiveBowlSizeKcal;
          return (
            <MonochromeRiceBowl
              key={idx}
              bowlIndex={idx}
              bowlKcal={effectiveBowlSizeKcal}
              fillRatio={fillRatio}
            />
          );
        })}
      </div>
    </FlippableMetricCard>
  );
}
