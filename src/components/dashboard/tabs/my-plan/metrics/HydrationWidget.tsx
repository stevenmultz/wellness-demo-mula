"use client";

import { useId, useState } from "react";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import {
  WATER_BOTTLE_ML,
  WATER_TARGET_ML,
  rateWaterMl,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FillDropletIcon } from "../../sharedFillIcons";
import type { PlanDay } from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay } from "./metricShared";

// ─── Monochrome Water Bottle Icon (Standard 500 ml bottle, proportional fill) ─
function MonochromeWaterBottle({
  fillRatio,
  bottleIndex,
  bottleMl,
}: {
  fillRatio: number;
  bottleIndex: number;
  bottleMl: number;
}) {
  const clipId = useId();
  const clamped = Math.max(0, Math.min(1, fillRatio));
  const bodyTop = 6.5;
  const bodyBottom = 36.5;
  const bodyHeight = bodyBottom - bodyTop;
  const fillH = clamped * bodyHeight;
  const fillY = bodyBottom - fillH;
  const filledMl = Math.round(clamped * bottleMl);
  const isFull = clamped >= 0.999;

  const bottleBodyPath =
    "M9.2 6.5h5.6v2.2c0 .7.38 1.35.98 1.72l2.14 1.32A2.8 2.8 0 0 1 19.25 14.1v19.4a3 3 0 0 1-3 3h-8.5a3 3 0 0 1-3-3V14.1a2.8 2.8 0 0 1 1.33-2.36l2.14-1.32c.6-.37.98-1.02.98-1.72V6.5Z";

  return (
    <svg
      viewBox="0 0 24 38"
      className="w-5 h-8 sm:w-6 sm:h-9 shrink-0"
      role="img"
      aria-label={`Bottle ${bottleIndex + 1}: ${filledMl}/${bottleMl} ml`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={bottleBodyPath} />
        </clipPath>
      </defs>

      {/* Bottle Cap */}
      <rect
        x="8.2"
        y="1.2"
        width="7.6"
        height="3.6"
        rx="1.2"
        fill="currentColor"
        className={
          isFull
            ? "text-zinc-950 dark:text-white transition-colors duration-300"
            : "text-zinc-400/75 dark:text-white/25 transition-colors duration-300"
        }
      />

      {/* Empty Bottle Silhouette */}
      <path
        d={bottleBodyPath}
        fill="currentColor"
        className="text-zinc-300/80 dark:text-white/15"
      />

      {/* Monochrome Liquid Fill (rises from bottom based on today's intake) */}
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

// ─── 6. Water / Hydration Widget (5 Standard 500 ml Bottles = 2.5 L Daily) ───
export function HydrationWidget({
  days,
  currentDayNumber,
  onClick,
}: {
  days: PlanDay[];
  currentDayNumber?: number;
  onClick?: () => void;
}) {
  const BOTTLE_SIZE_ML = WATER_BOTTLE_ML;
  const BOTTLE_COUNT = Math.round(WATER_TARGET_ML / WATER_BOTTLE_ML);

  const todayDayNum =
    typeof currentDayNumber === "number" && Number.isFinite(currentDayNumber)
      ? currentDayNumber
      : 1;

  const getWaterMl = (d: PlanDay | undefined) => {
    if (!d?.userProgress) return 0;
    if (d.userProgress.waterMl !== undefined) return d.userProgress.waterMl;
    return extractNutritionFromMealNotes(d.userProgress.mealNotes).waterMl;
  };

  const elapsedDays = days.filter((d) => d.dayNumber <= todayDayNum);
  const todayDay = elapsedDays.find((d) => d.dayNumber === todayDayNum);
  const todayWaterMl = getWaterMl(todayDay);

  // Delta: 30-day average including today − 30-day average before today (matching Training & Sleep)
  const priorLoggedWater = elapsedDays
    .filter((d) => d.dayNumber < todayDayNum)
    .map(getWaterMl)
    .filter((ml) => ml > 0);

  let waterDeltaMl: number | undefined;
  if (todayWaterMl > 0 && priorLoggedWater.length >= 1) {
    const prevSum = priorLoggedWater.reduce((acc, ml) => acc + ml, 0);
    const prevAvg = prevSum / priorLoggedWater.length;
    const currentAvg = (prevSum + todayWaterMl) / (priorLoggedWater.length + 1);
    waterDeltaMl = Math.round(currentAvg - prevAvg);
  }

  const waterStatus = rateWaterMl(todayWaterMl, true);

  return (
    <FlippableMetricCard
      title="Water"
      periodLabel="/ day"
      icon={<FillDropletIcon />}
      status={waterStatus}
      frontClassName="space-y-3"
      onClick={onClick}
      valueSlot={
        <MetricValueDisplay
          value={(todayWaterMl / 1000).toFixed(2)}
          unit="L"
          delta={waterDeltaMl}
          deltaUnit=" ml"
          showDelta={waterDeltaMl !== undefined}
        />
      }
    >
      {/* Standard 500 ml Water Bottles filled proportionally in monochrome */}
      <div className="flex items-end justify-between gap-1 pt-1 h-9 sm:h-10">
        {Array.from({ length: BOTTLE_COUNT }, (_, idx) => {
          const fillRatio = (todayWaterMl - idx * BOTTLE_SIZE_ML) / BOTTLE_SIZE_ML;
          return (
            <MonochromeWaterBottle
              key={idx}
              bottleIndex={idx}
              bottleMl={BOTTLE_SIZE_ML}
              fillRatio={fillRatio}
            />
          );
        })}
      </div>
    </FlippableMetricCard>
  );
}
