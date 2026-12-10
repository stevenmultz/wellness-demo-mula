"use client";

import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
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

  const { latestWeightKg, latestHeightCm, lastMeasuredAt } = useMemo(() => {
    const wLog = sortedLogs.find(
      (m) => typeof m.weightKg === "number" && m.weightKg > 20 && m.weightKg < 300
    );
    const hLog = sortedLogs.find(
      (m) => typeof m.heightCm === "number" && m.heightCm >= 100 && m.heightCm <= 250
    );
    return {
      latestWeightKg: wLog?.weightKg ?? null,
      latestHeightCm: hLog?.heightCm ?? null,
      lastMeasuredAt: sortedLogs[0]?.recordedAt ?? null,
    };
  }, [sortedLogs]);

  const activeGoal = useMemo(
    () => GOAL_CONFIGS.find((g) => g.id === goalId) ?? GOAL_CONFIGS[1],
    [goalId]
  );

  const cardGoalRange = useMemo(() => {
    if (!latestHeightCm) return null;
    return computeGoalRangeKg(latestHeightCm, activeGoal.minBmi, activeGoal.maxBmi);
  }, [latestHeightCm, activeGoal]);

  const activeGoalName = isId ? activeGoal.idLabel : activeGoal.en;
  const activeWeightGoalText = cardGoalRange
    ? `${cardGoalRange.minKg}–${cardGoalRange.maxKg} kg`
    : activeCoachingTitle?.trim() || (isId ? "Isi tinggi badan" : "Set height");

  const lastMeasuredText = useMemo(() => {
    if (!lastMeasuredAt) return isId ? "Belum diukur" : "Not logged yet";
    const dt = new Date(lastMeasuredAt);
    if (Number.isNaN(dt.getTime())) return isId ? "Belum diukur" : "Not logged yet";
    return new Intl.DateTimeFormat(isId ? "id-ID" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(dt);
  }, [lastMeasuredAt, isId]);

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
        {/* Left: Detailed Athletic Anatomical Body Figure */}
        <div className="shrink-0 w-20 h-32 rounded-xl bg-white/[0.03] flex items-center justify-center relative overflow-hidden">
          <svg
            viewBox="0 0 100 160"
            className="w-16 h-28 text-zinc-200"
            fill="none"
            aria-hidden="true"
          >
            {/* Subtle biometric horizontal scan lines */}
            <line x1="10" y1="36" x2="90" y2="36" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" />
            <line x1="10" y1="68" x2="90" y2="68" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" />
            <line x1="10" y1="104" x2="90" y2="104" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" />
            <line x1="50" y1="10" x2="50" y2="150" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" strokeDasharray="2 3" />

            {/* Sculpted Head & Jawline */}
            <path
              d="M50 8 C44.5 8 41.5 12.2 41.5 17 C41.5 21.5 44.8 25.5 50 25.5 C55.2 25.5 58.5 21.5 58.5 17 C58.5 12.2 55.5 8 50 8 Z"
              fill="rgba(255,255,255,0.08)"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            {/* Neck & Trapezius */}
            <path
              d="M45.5 25 L44.5 30 L32 34.5 M54.5 25 L55.5 30 L68 34.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Broad Deltoids, Pecs, Lats & Waist (V-Taper Torso) */}
            <path
              d="M32 34.5 C27 35.5 23.5 39.5 23 45.5 L26 57 L32.5 52 L34 73 C34.5 79 36.5 83 50 83 C63.5 83 65.5 79 66 73 L67.5 52 L74 57 L77 45.5 C76.5 39.5 73 35.5 68 34.5 L55.5 30.5 H44.5 Z"
              fill="rgba(255,255,255,0.07)"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Pectoral & Abdominal Muscle Contours */}
            <path
              d="M35 44.5 C39 48.5 45 48.5 49 46 M65 44.5 C61 48.5 55 48.5 51 46"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <path
              d="M43 54 H57 M44 61 H56 M45 68 H55"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <line x1="50" y1="47" x2="50" y2="75" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />

            {/* Left & Right Arms (Biceps -> Forearms -> Hands) */}
            <path
              d="M23 45.5 L18.5 62 L15 79 C14.5 81.5 16.5 83 18.5 82 L22.5 66 L26 57"
              fill="rgba(255,255,255,0.05)"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M77 45.5 L81.5 62 L85 79 C85.5 81.5 83.5 83 81.5 82 L77.5 66 L74 57"
              fill="rgba(255,255,255,0.05)"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Pelvis, Quads, Knees & Calves */}
            <path
              d="M34 80 L31.5 108 L33.5 117 L32 138 L33.5 150 C33.5 152 38.5 152 39 149.5 L40.5 136 L42.5 116 L46.5 93 L50 88 L53.5 93 L57.5 116 L59.5 136 L61 149.5 C61.5 152 66.5 152 66.5 150 L68 138 L66.5 117 L68.5 108 L66 80"
              fill="rgba(255,255,255,0.06)"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Quad & Knee Detailing */}
            <path
              d="M38.5 95 C39.5 102 40 107 38.5 112 M61.5 95 C60.5 102 60 107 61.5 112"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1"
              strokeLinecap="round"
            />

            {/* Biometric Core & Heart Telemetry Nodes */}
            <circle cx="54.5" cy="43" r="2" fill="var(--semantic-red-dot)" />
            <circle cx="50" cy="61" r="2.2" fill="var(--semantic-green-dot)" />
          </svg>
        </div>

        {/* Right: Weight, Height, Goal, Weight Goal & Last Measured */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="grid grid-cols-2 gap-3">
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

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Goal
              </span>
              <span className="block text-xs sm:text-sm font-geometric font-semibold text-white truncate">
                {activeGoalName}
              </span>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Weight Goal
              </span>
              <span className="block text-xs sm:text-sm font-geometric font-semibold text-[var(--semantic-green)] truncate tabular-nums">
                {activeWeightGoalText}
              </span>
            </div>
          </div>

          <div className="pt-0.5 flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 shrink-0">
              {isId ? "Terakhir ukur:" : "Last measured:"}
            </span>
            <span className="text-[11px] font-mono text-zinc-300 truncate">
              {lastMeasuredText}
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
