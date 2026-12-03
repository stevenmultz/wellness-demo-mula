"use client";

import { useState } from "react";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import { computeMacroCalorieSplit } from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FillUtensilsIcon } from "../../sharedFillIcons";
import type { PlanDay } from "../myPlanUtils";
import { FlippableMetricCard } from "./metricShared";

// ─── 4. Macros Widget (30-Day Caloric 4/4/9 Carbs / Protein / Fat Donut Chart) ─
export function MacrosWidget({
  days,
  currentDayNumber,
  onClick,
}: {
  days: PlanDay[];
  currentDayNumber?: number;
  onClick?: () => void;
}) {
  const todayDayNum =
    typeof currentDayNumber === "number" && Number.isFinite(currentDayNumber)
      ? currentDayNumber
      : 1;

  const getDayMacros = (d: PlanDay | undefined) => {
    const p = d?.userProgress;
    if (!p) return { carbsG: 0, proteinG: 0, fatG: 0 };
    if ((p.carbsG ?? 0) > 0 || (p.proteinG ?? 0) > 0 || (p.fatG ?? 0) > 0) {
      return {
        carbsG: p.carbsG ?? 0,
        proteinG: p.proteinG ?? 0,
        fatG: p.fatG ?? 0,
      };
    }
    const legacy = extractNutritionFromMealNotes(p.mealNotes);
    return { carbsG: legacy.carbsG, proteinG: legacy.proteinG, fatG: legacy.fatG };
  };

  // 30-day average macros across logged days (Carbs, Protein, Fat)
  const loggedMacroDays = days
    .filter((d) => d.dayNumber <= todayDayNum)
    .slice(-30)
    .map(getDayMacros)
    .filter((m) => m.carbsG > 0 || m.proteinG > 0 || m.fatG > 0);

  const displayCarbsG =
    loggedMacroDays.length > 0
      ? Math.round(
          loggedMacroDays.reduce((a, m) => a + m.carbsG, 0) / loggedMacroDays.length
        )
      : 0;
  const displayProteinG =
    loggedMacroDays.length > 0
      ? Math.round(
          loggedMacroDays.reduce((a, m) => a + m.proteinG, 0) / loggedMacroDays.length
        )
      : 0;
  const displayFatG =
    loggedMacroDays.length > 0
      ? Math.round(
          loggedMacroDays.reduce((a, m) => a + m.fatG, 0) / loggedMacroDays.length
        )
      : 0;

  // Scientific caloric macro split (Carbs 4 kcal/g, Protein 4 kcal/g, Fat 9 kcal/g; sums strictly to 100%)
  const { carbsPct, proteinPct, fatPct } = computeMacroCalorieSplit(
    displayCarbsG,
    displayProteinG,
    displayFatG
  );

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const carbsLen = (carbsPct / 100) * circumference;
  const proteinLen = (proteinPct / 100) * circumference;
  const fatLen = (fatPct / 100) * circumference;

  return (
    <FlippableMetricCard
      title="Macros"
      periodLabel="/ mo"
      icon={<FillUtensilsIcon />}
      frontClassName="space-y-3"
      onClick={onClick}
      valueSlot={null}
    >
      {/* Carbs / Protein / Fat Donut Chart (% of daily calories: 4/4/9) */}
      <div className="flex items-center gap-5 pt-1">
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 88 88"
            className="w-20 h-20 -rotate-90 overflow-visible"
            role="img"
            aria-label={`Carbs ${carbsPct}%, Protein ${proteinPct}%, Fat ${fatPct}%`}
          >
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              strokeWidth="10"
              className="stroke-zinc-300/50 dark:stroke-white/10"
            />
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke="#71717a"
              strokeWidth="10"
              strokeDasharray={`${carbsLen} ${circumference}`}
              strokeDashoffset={0}
            />
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke="#18181b"
              strokeWidth="10"
              strokeDasharray={`${proteinLen} ${circumference}`}
              strokeDashoffset={-carbsLen}
            />
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke="#b4b4bb"
              strokeWidth="10"
              strokeDasharray={`${fatLen} ${circumference}`}
              strokeDashoffset={-(carbsLen + proteinLen)}
            />
          </svg>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#71717a] shrink-0" />
              <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                Carbs
              </span>
            </div>
            <div className="font-mono">
              <span className="font-semibold text-zinc-950 dark:text-white">
                {carbsPct}%
              </span>
              {displayCarbsG > 0 && (
                <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">
                  ({displayCarbsG}g)
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#18181b] dark:bg-white shrink-0" />
              <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                Protein
              </span>
            </div>
            <div className="font-mono">
              <span className="font-semibold text-zinc-950 dark:text-white">
                {proteinPct}%
              </span>
              {displayProteinG > 0 && (
                <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">
                  ({displayProteinG}g)
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#b4b4bb] shrink-0" />
              <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                Fat
              </span>
            </div>
            <div className="font-mono">
              <span className="font-semibold text-zinc-950 dark:text-white">
                {fatPct}%
              </span>
              {displayFatG > 0 && (
                <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">
                  ({displayFatG}g)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </FlippableMetricCard>
  );
}
