"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus, Search, X } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FOOD_CATALOG } from "@/wellness/utils/food-catalog";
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

function estimateFoodRowCalories(name: string, grams: number): number {
  const q = name.trim().toLowerCase();
  const matched = FOOD_CATALOG.find(
    (item) => item.nameId.toLowerCase() === q || item.nameEn.toLowerCase() === q
  );
  const scale = grams / 100;
  if (matched) {
    return Math.round(matched.calories * scale);
  }
  return Math.round(grams * 1.5);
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
  const [openRowIdx, setOpenRowIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openRowIdx === null) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenRowIdx(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenRowIdx(null);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [openRowIdx]);

  const syncRowsToDraft = (nextRows: SimpleFoodRow[]) => {
    setRows(nextRows);
    clearError();

    let totalCalories = 0;
    const validEntries: MealDraft["mealEntries"] = [];

    for (const row of nextRows) {
      const cleanName = row.name.trim();
      const gramsNum = Math.round(Number(row.grams));
      if (!cleanName || !Number.isFinite(gramsNum) || gramsNum <= 0) continue;
      const clampedGrams = Math.min(5000, gramsNum);
      totalCalories += estimateFoodRowCalories(cleanName, clampedGrams);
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
      carbsG: 0,
      proteinG: 0,
      fatG: 0,
    }));
  };

  const totalGrams = rows.reduce((acc, r) => {
    const g = Math.round(Number(r.grams));
    return r.name.trim() && Number.isFinite(g) && g > 0 ? acc + Math.min(5000, g) : acc;
  }, 0);

  return (
    <div ref={containerRef} className="home-stack min-w-0">
      {mealSyncedFromDailyLog && (
        <div className="glass-widget glass-widget-info home-widget-pad text-xs text-emerald-700 dark:text-emerald-300">
          {isId
            ? "Tersinkron dari catatan harianmu — sesuaikan bila perlu."
            : "Synced from today's daily log — adjust if needed."}
        </div>
      )}

      <div className="glass-widget glass-widget-info home-widget-pad space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="home-widget-label">
            {isId ? "CATATAN MAKAN" : "FOOD LOG"}
          </span>
          <span className="home-widget-unit tabular-nums">
            {totalGrams}g · {mealDraft.calories ?? 0} kcal
          </span>
        </div>

        <div className="space-y-2">
          {rows.map((row, idx) => {
            const q = row.name.trim().toLowerCase();
            const isOpen = openRowIdx === idx;
            const filteredCatalog = q
              ? FOOD_CATALOG.filter(
                  (item) =>
                    item.nameId.toLowerCase().includes(q) ||
                    item.nameEn.toLowerCase().includes(q)
                )
              : FOOD_CATALOG;

            return (
              <div key={idx} className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <div className="flex items-center h-11 bg-white/75 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/10 focus-within:border-zinc-950 dark:focus-within:border-white">
                    <Search className="w-3.5 h-3.5 text-zinc-400 ml-3 shrink-0" />
                    <input
                      type="text"
                      value={row.name}
                      onFocus={() => setOpenRowIdx(idx)}
                      onChange={(e) => {
                        const next = rows.map((r, i) =>
                          i === idx ? { ...r, name: e.target.value } : r
                        );
                        syncRowsToDraft(next);
                        setOpenRowIdx(idx);
                      }}
                      placeholder={
                        isId
                          ? "Cari / pilih makanan..."
                          : "Search / select food..."
                      }
                      aria-label={isId ? `Jenis makanan ${idx + 1}` : `Food type ${idx + 1}`}
                      aria-expanded={isOpen}
                      aria-autocomplete="list"
                      className="flex-1 min-w-0 h-full px-2.5 bg-transparent text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setOpenRowIdx(isOpen ? null : idx)}
                      aria-label={isId ? "Buka daftar makanan" : "Toggle food list"}
                      className="h-full px-2.5 text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center justify-center transition cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {isOpen && (
                    <div
                      role="listbox"
                      aria-label={isId ? "Daftar makanan" : "Food list"}
                      className="dashboard-nav-boxed absolute left-0 right-0 top-[calc(100%+4px)] z-40 max-h-56 overflow-y-auto bg-white dark:bg-[#14151a] border border-zinc-200/90 dark:border-white/15 shadow-xl divide-y divide-zinc-200/60 dark:divide-white/10"
                    >
                      {filteredCatalog.length === 0 ? (
                        <div className="px-3.5 py-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {isId
                            ? "Tidak ada di daftar — nama kustom tetap tersimpan."
                            : "No match in list — custom name will be kept."}
                        </div>
                      ) : (
                        filteredCatalog.slice(0, 30).map((item) => {
                          const label = isId ? item.nameId : item.nameEn;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={row.name.trim().toLowerCase() === label.toLowerCase()}
                              onClick={() => {
                                const next = rows.map((r, i) =>
                                  i === idx
                                    ? {
                                        name: label,
                                        grams: r.grams.trim() ? r.grams : "150",
                                      }
                                    : r
                                );
                                syncRowsToDraft(next);
                                setOpenRowIdx(null);
                              }}
                              className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs sm:text-sm hover:bg-zinc-100/80 dark:hover:bg-white/10 transition cursor-pointer"
                            >
                              <span className="font-medium text-zinc-950 dark:text-white truncate">
                                {label}
                              </span>
                              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                                {item.calories} kcal/100g
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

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
                    className="w-full h-11 pl-3 pr-7 bg-white/75 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/10 text-sm font-geometric font-semibold tabular-nums text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 home-widget-unit">
                    g
                  </span>
                </div>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = rows.filter((_, i) => i !== idx);
                      syncRowsToDraft(next);
                      setOpenRowIdx(null);
                    }}
                    aria-label={isId ? "Hapus makanan" : "Remove food"}
                    className="w-8 h-8 inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-zinc-950 dark:hover:text-white transition cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, { name: "", grams: "" }])}
          className="w-full h-10 bg-white/60 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 text-xs font-geometric font-semibold text-zinc-900 dark:text-white hover:opacity-85 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isId ? "Tambah Makanan" : "Add Food"}</span>
        </button>
      </div>
    </div>
  );
}
