"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { createPortal } from "react-dom";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { BodyMetricPoint } from "../BodyProgressWidget";
import { getModalPortalRoot } from "../shared";

type BodyGoalId = "cutting" | "ideal" | "bulking" | "maintain";

const GOAL_CONFIGS: ReadonlyArray<{
  id: BodyGoalId;
  en: string;
  idLabel: string;
  minBmi: number;
  maxBmi: number;
  descEn: string;
  descId: string;
}> = [
  {
    id: "cutting",
    en: "Lean / Cutting",
    idLabel: "Kurus / Cutting",
    minBmi: 18.5,
    maxBmi: 20.9,
    descEn: "Lower body fat with defined lean frame",
    descId: "Turun lemak & tampilan tubuh lebih ramping",
  },
  {
    id: "ideal",
    en: "Ideal Athletic",
    idLabel: "Ideal Atletis",
    minBmi: 21.0,
    maxBmi: 22.9,
    descEn: "Balanced strength, energy & proportion",
    descId: "Proporsi ideal, bertenaga & seimbang",
  },
  {
    id: "bulking",
    en: "Bulking / Muscle",
    idLabel: "Bulking / Otot",
    minBmi: 23.0,
    maxBmi: 25.0,
    descEn: "Build dense muscle mass & strength",
    descId: "Tambah massa otot & kekuatan tubuh",
  },
  {
    id: "maintain",
    en: "Maintain",
    idLabel: "Jaga Stabil",
    minBmi: 20.0,
    maxBmi: 23.5,
    descEn: "Sustain current weight & daily vitality",
    descId: "Pertahankan berat stabil & kebugaran",
  },
];

const GOAL_STORAGE_KEY = "zera-body-goal-id";

function computeGoalRangeKg(heightCm: number, minBmi: number, maxBmi: number) {
  const hm = heightCm / 100;
  const h2 = hm * hm;
  return {
    minKg: Math.round(minBmi * h2 * 10) / 10,
    maxKg: Math.round(maxBmi * h2 * 10) / 10,
  };
}

function classifyBmi(bmi: number, isId: boolean) {
  if (bmi < 18.5) return { label: isId ? "Kurus" : "Underweight", tone: "var(--semantic-orange-dot)" };
  if (bmi < 23.0) return { label: isId ? "Ideal" : "Ideal", tone: "var(--semantic-green-dot)" };
  if (bmi < 25.0) return { label: isId ? "Berisi / Berotot" : "Athletic / Solid", tone: "var(--semantic-orange-dot)" };
  return { label: isId ? "Berlebih" : "Overweight", tone: "var(--semantic-red-dot)" };
}

export function BodyAnatomyWidget({
  bodyMetricLogs,
  activeCoachingTitle,
  onLogSelfBodyWeight,
}: {
  bodyMetricLogs: BodyMetricPoint[];
  activeCoachingTitle?: string | null;
  onLogSelfBodyWeight?: (
    weightKg: number,
    waistCm?: number | null,
    heightCm?: number | null
  ) => Promise<boolean>;
}) {
  const { locale } = useLocale();
  const isId = locale === "id";

  const [goalId, setGoalId] = useState<BodyGoalId>(() => {
    if (typeof window === "undefined") return "ideal";
    const saved = localStorage.getItem(GOAL_STORAGE_KEY);
    if (saved === "cutting" || saved === "ideal" || saved === "bulking" || saved === "maintain") {
      return saved;
    }
    return "ideal";
  });
  const [pageOpen, setPageOpen] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [heightInput, setHeightInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sortedLogs = useMemo(
    () =>
      [...bodyMetricLogs].sort(
        (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
      ),
    [bodyMetricLogs]
  );

  const { latestWeightKg, latestHeightCm } = useMemo(() => {
    const w =
      sortedLogs.find((m) => typeof m.weightKg === "number" && m.weightKg > 20 && m.weightKg < 300)
        ?.weightKg ?? null;
    const h =
      sortedLogs.find((m) => typeof m.heightCm === "number" && m.heightCm >= 100 && m.heightCm <= 250)
        ?.heightCm ?? null;
    return { latestWeightKg: w, latestHeightCm: h };
  }, [sortedLogs]);

  const activeGoal = useMemo(
    () => GOAL_CONFIGS.find((g) => g.id === goalId) ?? GOAL_CONFIGS[1],
    [goalId]
  );

  const cardGoalRange = useMemo(() => {
    if (!latestHeightCm) return null;
    return computeGoalRangeKg(latestHeightCm, activeGoal.minBmi, activeGoal.maxBmi);
  }, [latestHeightCm, activeGoal]);

  const activeGoalLabel = useMemo(() => {
    const base = isId ? activeGoal.idLabel : activeGoal.en;
    if (cardGoalRange) {
      return `${base} (${cardGoalRange.minKg}–${cardGoalRange.maxKg} kg)`;
    }
    return activeCoachingTitle?.trim() || base;
  }, [activeGoal, isId, cardGoalRange, activeCoachingTitle]);

  const handleOpenPage = () => {
    setWeightInput(latestWeightKg ? String(latestWeightKg) : "");
    setHeightInput(latestHeightCm ? String(latestHeightCm) : "");
    setErrorMsg(null);
    setPageOpen(true);
  };

  const handleSelectGoal = (nextId: BodyGoalId) => {
    setGoalId(nextId);
    if (typeof window !== "undefined") {
      localStorage.setItem(GOAL_STORAGE_KEY, nextId);
      window.dispatchEvent(new Event("zera-body-goal-change"));
    }
  };

  const draftWeight = Number(weightInput);
  const draftHeight = Number(heightInput);
  const hasValidDraftHeight = Number.isFinite(draftHeight) && draftHeight >= 100 && draftHeight <= 250;
  const hasValidDraftWeight = Number.isFinite(draftWeight) && draftWeight >= 20 && draftWeight <= 300;
  const draftBmi =
    hasValidDraftHeight && hasValidDraftWeight
      ? Math.round((draftWeight / Math.pow(draftHeight / 100, 2)) * 10) / 10
      : null;

  const handleSaveLog = async () => {
    if (busy || !onLogSelfBodyWeight) return;
    if (!hasValidDraftWeight) {
      setErrorMsg(isId ? "Masukkan berat badan valid (20–300 kg)." : "Enter valid weight (20–300 kg).");
      return;
    }
    if (heightInput.trim() && !hasValidDraftHeight) {
      setErrorMsg(isId ? "Masukkan tinggi badan valid (100–250 cm)." : "Enter valid height (100–250 cm).");
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      const ok = await onLogSelfBodyWeight(
        draftWeight,
        null,
        hasValidDraftHeight ? Math.round(draftHeight) : null
      );
      if (ok !== false) setPageOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpenPage}
        className="glass-widget w-full rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
      >
        {/* Left: Minimalist Athletic Body Silhouette */}
        <div className="shrink-0 w-16 h-24 rounded-xl bg-white/[0.04] flex items-center justify-center relative overflow-hidden">
          <svg
            viewBox="0 0 64 96"
            className="w-12 h-20 text-zinc-200"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="32" cy="11" r="6" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M17 26 C17 21 23 19 32 19 C41 19 47 21 47 26 L43 49 C42.5 52 40 54 32 54 C24 54 21.5 52 21 49 Z"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="rgba(255,255,255,0.06)"
            />
            <path
              d="M17 25 L11 46 C10.5 48 12 49.5 14 48.5 L19 33"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M47 25 L53 46 C53.5 48 52 49.5 50 48.5 L45 33"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1="32"
              y1="22"
              x2="32"
              y2="51"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx="32" cy="34" r="2.2" fill="var(--semantic-green-dot)" />
            <path
              d="M22 53 L20 86 C20 88 22.5 89 24.5 88 L29 61 L32 56 L35 61 L39.5 88 C41.5 89 44 88 44 86 L42 53"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Right: Weight, Height & Goal (no "Body Anatomy" title) */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="grid grid-cols-2 gap-3 flex-1">
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  {isId ? "Berat Badan" : "Weight"}
                </span>
                <span className="block text-base sm:text-lg font-geometric font-semibold text-white tabular-nums">
                  {latestWeightKg !== null ? `${latestWeightKg} kg` : "— kg"}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  {isId ? "Tinggi Badan" : "Height"}
                </span>
                <span className="block text-base sm:text-lg font-geometric font-semibold text-white tabular-nums">
                  {latestHeightCm !== null ? `${latestHeightCm} cm` : "— cm"}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0 mt-1" />
          </div>

          <div className="pt-0.5 flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 shrink-0">
              Goal:
            </span>
            <span className="text-xs font-geometric font-semibold text-white truncate">
              {activeGoalLabel}
            </span>
          </div>
        </div>
      </button>

      {pageOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isId ? "Catat Berat & Tinggi Badan" : "Body Metrics & Goal"}
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
            className="fixed inset-0 z-[80] bg-[#08090b] text-zinc-100 flex flex-col overflow-y-auto"
          >
            <div className="w-full max-w-xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setPageOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{isId ? "Kembali" : "Back"}</span>
                  </button>
                  <span className="text-xs font-mono uppercase tracking-[0.14em] text-zinc-400">
                    {isId ? "Catat Log Tubuh" : "Body Log"}
                  </span>
                </div>

                {/* Weight & Height Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.05] p-4 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      {isId ? "Berat Badan (kg)" : "Weight (kg)"}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={20}
                      max={300}
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      placeholder="68.5"
                      className="w-full bg-transparent text-xl font-geometric font-semibold text-white outline-none tabular-nums placeholder:text-zinc-600"
                    />
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] p-4 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      {isId ? "Tinggi Badan (cm)" : "Height (cm)"}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={100}
                      max={250}
                      value={heightInput}
                      onChange={(e) => setHeightInput(e.target.value)}
                      placeholder="174"
                      className="w-full bg-transparent text-xl font-geometric font-semibold text-white outline-none tabular-nums placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                {/* Live BMI Summary */}
                {draftBmi !== null && (
                  <div className="rounded-2xl bg-white/[0.05] p-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                        {isId ? "Indeks Massa Tubuh (BMI)" : "Body Mass Index (BMI)"}
                      </span>
                      <span className="text-lg font-geometric font-semibold text-white tabular-nums">
                        {draftBmi}
                      </span>
                    </div>
                    <span
                      style={{ color: classifyBmi(draftBmi, isId).tone }}
                      className="text-xs font-mono font-semibold uppercase tracking-wider"
                    >
                      {classifyBmi(draftBmi, isId).label}
                    </span>
                  </div>
                )}

                {/* Goal Calculator (Ideal Weight Range per Goal based on Height) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      {isId ? "Pilih Goal & Berat Ideal" : "Choose Goal & Ideal Weight"}
                    </span>
                    {hasValidDraftHeight && (
                      <span className="text-[11px] font-mono text-zinc-500">
                        {Math.round(draftHeight)} cm
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {GOAL_CONFIGS.map((g) => {
                      const active = goalId === g.id;
                      const range = hasValidDraftHeight
                        ? computeGoalRangeKg(draftHeight, g.minBmi, g.maxBmi)
                        : null;
                      let deltaText: string | null = null;
                      if (range && hasValidDraftWeight) {
                        if (draftWeight < range.minKg) {
                          const diff = Math.round((range.minKg - draftWeight) * 10) / 10;
                          deltaText = isId ? `+${diff} kg menuju target` : `+${diff} kg to target`;
                        } else if (draftWeight > range.maxKg) {
                          const diff = Math.round((draftWeight - range.maxKg) * 10) / 10;
                          deltaText = isId ? `-${diff} kg menuju target` : `-${diff} kg to target`;
                        } else {
                          deltaText = isId ? "Sudah masuk rentang target" : "Within target range";
                        }
                      }

                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGoal(g.id)}
                          className={`p-3.5 rounded-2xl text-left transition cursor-pointer space-y-1 ${
                            active
                              ? "bg-white text-zinc-950"
                              : "bg-white/[0.05] text-zinc-200 hover:bg-white/[0.08]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-geometric font-semibold">
                              {isId ? g.idLabel : g.en}
                            </span>
                            {range && (
                              <span
                                className={`text-[11px] font-mono font-semibold tabular-nums ${
                                  active ? "text-zinc-800" : "text-zinc-300"
                                }`}
                              >
                                {range.minKg}–{range.maxKg} kg
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] leading-snug ${
                              active ? "text-zinc-600" : "text-zinc-400"
                            }`}
                          >
                            {deltaText ?? (isId ? g.descId : g.descEn)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Logs */}
                {sortedLogs.length > 0 && (
                  <div className="space-y-2">
                    <span className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      {isId ? "Riwayat Catatan" : "Recent Logs"}
                    </span>
                    <div className="space-y-1.5">
                      {sortedLogs.slice(0, 5).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.04] text-xs"
                        >
                          <span className="font-mono text-zinc-400">
                            {new Intl.DateTimeFormat(isId ? "id-ID" : "en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              timeZone: "Asia/Jakarta",
                            }).format(new Date(log.recordedAt))}
                          </span>
                          <span className="font-mono font-semibold text-white tabular-nums">
                            {log.weightKg ? `${log.weightKg} kg` : "—"}
                            {log.heightCm ? ` · ${log.heightCm} cm` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs font-mono text-[var(--semantic-red)]">{errorMsg}</p>
                )}
              </div>

              {/* Bottom 1/3 Back + 2/3 Save */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPageOpen(false)}
                  className="w-1/3 h-12 rounded-2xl bg-white/[0.08] text-xs font-geometric font-semibold text-zinc-200 cursor-pointer"
                >
                  {isId ? "Kembali" : "Back"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveLog}
                  className="w-2/3 h-12 rounded-2xl bg-white text-zinc-950 text-xs font-geometric font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? isId
                      ? "Menyimpan..."
                      : "Saving..."
                    : isId
                      ? "Catat Log"
                      : "Save Log"}
                </button>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}
    </>
  );
}
