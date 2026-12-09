"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FOOD_CATALOG } from "@/wellness/utils/food-catalog";
import { StepHeader } from "./SleepMealSteps";
import type { MealDraft, SubStepId } from "./checkInUtils";

interface SimpleFoodRow {
  name: string;
  grams: string;
}

function parseSimpleFoodRows(mealDraft: MealDraft): SimpleFoodRow[] {
  const rows: SimpleFoodRow[] = [];
  for (const entry of mealDraft.mealEntries || []) {
    const raw = (entry.mealItem || "").trim();
    if (!raw) continue;
    const match = /^(.+?)\s*\((\d+(?:\.\d+)?)\s*g\)$/i.exec(raw);
    if (match) {
      rows.push({ name: match[1].trim(), grams: match[2] });
    } else {
      rows.push({ name: raw, grams: "150" });
    }
  }
  return rows.length > 0 ? rows : [{ name: "", grams: "" }];
}

function estimateFoodRowNutrition(name: string, grams: number) {
  const q = name.trim().toLowerCase();
  const matched = FOOD_CATALOG.find(
    (item) => item.nameId.toLowerCase() === q || item.nameEn.toLowerCase() === q
  );
  const scale = grams / 100;
  if (matched) {
    return {
      calories: Math.round(matched.calories * scale),
      carbsG: Math.round(matched.carbsG * scale),
      proteinG: Math.round(matched.proteinG * scale),
      fatG: Math.round(matched.fatG * scale),
    };
  }
  return {
    calories: Math.round(grams * 1.5),
    carbsG: Math.round(grams * 0.18),
    proteinG: Math.round(grams * 0.09),
    fatG: Math.round(grams * 0.05),
  };
}

export function SimpleMealStep({
  currentSubStep: _currentSubStep,
  dayNumber: _dayNumber,
  recommendedMeals: _recommendedMeals,
  mealDraft,
  setMealDraft,
  clearError,
  mealSyncedFromDailyLog,
}: {
  currentSubStep: SubStepId;
  dayNumber: number;
  recommendedMeals: string[];
  mealDraft: MealDraft;
  setMealDraft: React.Dispatch<React.SetStateAction<MealDraft>>;
  clearError: () => void;
  mealSyncedFromDailyLog?: boolean;
}) {
  const { locale } = useLocale();
  const isId = locale === "id";
  const [rows, setRows] = useState<SimpleFoodRow[]>(() => parseSimpleFoodRows(mealDraft));

  const syncRowsToDraft = (nextRows: SimpleFoodRow[]) => {
    setRows(nextRows);
    clearError();

    let totalCalories = 0;
    let totalCarbs = 0;
    let totalProtein = 0;
    let totalFat = 0;
    const validEntries: MealDraft["mealEntries"] = [];

    for (const row of nextRows) {
      const cleanName = row.name.trim();
      const gramsNum = Math.round(Number(row.grams));
      if (!cleanName || !Number.isFinite(gramsNum) || gramsNum <= 0) continue;
      const clampedGrams = Math.min(5000, gramsNum);
      const macros = estimateFoodRowNutrition(cleanName, clampedGrams);
      totalCalories += macros.calories;
      totalCarbs += macros.carbsG;
      totalProtein += macros.proteinG;
      totalFat += macros.fatG;
      validEntries.push({
        status: "followed",
        mealItem: `${cleanName} (${clampedGrams}g)`,
      });
    }

    setMealDraft((prev) => ({
      ...prev,
      plateSlots: { breakfast: {}, lunch: {}, dinner: {}, snack: {} },
      mealsCount: Math.max(1, validEntries.length),
      mealEntries: validEntries,
      calories: totalCalories,
      carbsG: totalCarbs,
      proteinG: totalProtein,
      fatG: totalFat,
    }));
  };

  const totalGrams = rows.reduce((acc, r) => {
    const g = Math.round(Number(r.grams));
    return r.name.trim() && Number.isFinite(g) && g > 0 ? acc + Math.min(5000, g) : acc;
  }, 0);

  return (
    <div className="space-y-4 min-w-0">
      <StepHeader
        title={isId ? "Makan apa hari ini?" : "What did you eat today?"}
        subtitle={
          isId
            ? "Masukkan jenis makanan dan beratnya (gram)."
            : "Enter the food type and its weight (grams)."
        }
      />

      {mealSyncedFromDailyLog && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-300">
          {isId
            ? "Tersinkron dari catatan harianmu — sesuaikan bila perlu."
            : "Synced from today's daily log — adjust if needed."}
        </div>
      )}

      <datalist id="zera-food-suggestions">
        {FOOD_CATALOG.map((item) => (
          <option key={item.id} value={isId ? item.nameId : item.nameEn} />
        ))}
      </datalist>

      <div className="space-y-2.5">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 rounded-2xl bg-white dark:bg-[#141414] border border-zinc-200/80 dark:border-white/10 p-2.5"
          >
            <input
              type="text"
              list="zera-food-suggestions"
              value={row.name}
              onChange={(e) => {
                const next = rows.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r));
                syncRowsToDraft(next);
              }}
              placeholder={isId ? "Jenis makanan (mis. Nasi Putih)" : "Food type (e.g. Chicken Breast)"}
              aria-label={isId ? `Jenis makanan ${idx + 1}` : `Food type ${idx + 1}`}
              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-zinc-50 dark:bg-white/[0.04] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:ring-1 focus:ring-zinc-950 dark:focus:ring-white/40"
            />
            <div className="relative w-24 shrink-0">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={5000}
                value={row.grams}
                onChange={(e) => {
                  const next = rows.map((r, i) =>
                    i === idx ? { ...r, grams: e.target.value } : r
                  );
                  syncRowsToDraft(next);
                }}
                placeholder="150"
                aria-label={isId ? `Berat gram ${idx + 1}` : `Weight grams ${idx + 1}`}
                className="w-full h-10 pl-3 pr-7 rounded-xl bg-zinc-50 dark:bg-white/[0.04] text-sm font-mono tabular-nums text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:ring-1 focus:ring-zinc-950 dark:focus:ring-white/40"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-zinc-400">
                g
              </span>
            </div>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = rows.filter((_, i) => i !== idx);
                  syncRowsToDraft(next);
                }}
                aria-label={isId ? "Hapus makanan" : "Remove food"}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, { name: "", grams: "" }])}
        className="w-full h-10 rounded-xl border border-dashed border-zinc-300 dark:border-white/20 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{isId ? "Tambah Makanan" : "Add Food"}</span>
      </button>

      <div className="p-3.5 rounded-2xl bg-zinc-950 dark:bg-white/10 text-white flex items-center justify-between gap-3 text-xs font-mono">
        <span className="text-zinc-400">
          {isId ? "Total" : "Total"} · {totalGrams}g
        </span>
        <span>
          {mealDraft.calories ?? 0} kcal · P {mealDraft.proteinG ?? 0}g · C {mealDraft.carbsG ?? 0}g
        </span>
      </div>
    </div>
  );
}
