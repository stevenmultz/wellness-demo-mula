"use client";

import { useMemo, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { BodyMetricPoint } from "../BodyProgressWidget";
import { getModalPortalRoot } from "../shared";

const GOAL_OPTIONS = [
  { id: "fat-loss", en: "Fat Loss", idLabel: "Turun Lemak" },
  { id: "lean-muscle", en: "Lean Muscle", idLabel: "Otot & Definisi" },
  { id: "athletic", en: "Athletic Performance", idLabel: "Performa Atletik" },
  { id: "longevity", en: "Longevity & Balance", idLabel: "Kebugaran & Umur Panjang" },
] as const;

const GOAL_STORAGE_KEY = "zera-body-goal-id";

export function BodyAnatomyWidget({
  bodyMetricLogs,
  activeCoachingTitle,
  onLogSelfBodyWeight,
}: {
  bodyMetricLogs: BodyMetricPoint[];
  activeCoachingTitle?: string | null;
  onLogSelfBodyWeight?: (weightKg: number, waistCm?: number | null) => Promise<boolean>;
}) {
  const { locale } = useLocale();
  const isId = locale === "id";

  const [goalId, setGoalId] = useState<string>(() => {
    if (typeof window === "undefined") return "lean-muscle";
    return localStorage.getItem(GOAL_STORAGE_KEY) || "lean-muscle";
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [busy, setBusy] = useState(false);

  const { latestWeightKg, latestHeightCm } = useMemo(() => {
    const sorted = [...bodyMetricLogs].sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    );
    const w = sorted.find((m) => typeof m.weightKg === "number" && m.weightKg > 20 && m.weightKg < 300)?.weightKg ?? null;
    const h = sorted.find((m) => typeof m.heightCm === "number" && m.heightCm >= 100 && m.heightCm <= 250)?.heightCm ?? null;
    return { latestWeightKg: w, latestHeightCm: h };
  }, [bodyMetricLogs]);

  const activeGoalLabel = useMemo(() => {
    const found = GOAL_OPTIONS.find((g) => g.id === goalId);
    if (found) return isId ? found.idLabel : found.en;
    return activeCoachingTitle?.trim() || (isId ? "Otot & Definisi" : "Lean Muscle");
  }, [goalId, isId, activeCoachingTitle]);

  const handleOpen = () => {
    setWeightInput(latestWeightKg ? String(latestWeightKg) : "");
    setModalOpen(true);
  };

  const handleSelectGoal = (nextId: string) => {
    setGoalId(nextId);
    if (typeof window !== "undefined") {
      localStorage.setItem(GOAL_STORAGE_KEY, nextId);
    }
  };

  const handleSaveWeight = async () => {
    if (busy || !onLogSelfBodyWeight) return;
    const w = Number(weightInput);
    if (!Number.isFinite(w) || w < 20 || w > 300) return;
    setBusy(true);
    try {
      const ok = await onLogSelfBodyWeight(w, null);
      if (ok !== false) setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="glass-widget w-full rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
      >
        {/* Left: Minimalist Athletic Body Anatomy Silhouette */}
        <div className="shrink-0 w-16 h-24 rounded-xl bg-white/[0.04] flex items-center justify-center relative overflow-hidden">
          <svg
            viewBox="0 0 64 96"
            className="w-12 h-20 text-zinc-200"
            fill="none"
            aria-hidden="true"
          >
            {/* Head */}
            <circle cx="32" cy="11" r="6" stroke="currentColor" strokeWidth="1.6" />
            {/* Shoulders & Torso */}
            <path
              d="M17 26 C17 21 23 19 32 19 C41 19 47 21 47 26 L43 49 C42.5 52 40 54 32 54 C24 54 21.5 52 21 49 Z"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="rgba(255,255,255,0.06)"
            />
            {/* Arms */}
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
            {/* Core / Midline Telemetry */}
            <line x1="32" y1="22" x2="32" y2="51" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="2 2" />
            <circle cx="32" cy="34" r="2.2" fill="var(--semantic-green-dot)" />
            {/* Legs */}
            <path
              d="M22 53 L20 86 C20 88 22.5 89 24.5 88 L29 61 L32 56 L35 61 L39.5 88 C41.5 89 44 88 44 86 L42 53"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Center: Weight, Height & Goal */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-400">
              {isId ? "Profil Tubuh" : "Body Anatomy"}
            </span>
            <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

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

      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isId ? "Atur Berat & Goal" : "Update Weight & Goal"}
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#121318] border border-white/10 p-5 sm:p-6 space-y-5 text-zinc-100 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-geometric font-semibold text-white">
                  {isId ? "Anatomi & Target Tubuh" : "Body Anatomy & Goal"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  {isId ? "Target / Goal Anda" : "Your Goal"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {GOAL_OPTIONS.map((g) => {
                    const active = goalId === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectGoal(g.id)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-geometric font-semibold text-left transition cursor-pointer ${
                          active
                            ? "bg-white text-zinc-950"
                            : "bg-white/[0.06] text-zinc-300 hover:bg-white/10"
                        }`}
                      >
                        {isId ? g.idLabel : g.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {onLogSelfBodyWeight && (
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    {isId ? "Catat Berat Badan Terbaru (kg)" : "Log Current Weight (kg)"}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={20}
                    max={300}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="e.g. 68.5"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.07] border border-white/10 text-sm font-mono text-white outline-none"
                  />
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-1/3 h-11 rounded-xl bg-white/[0.08] text-xs font-geometric font-semibold text-zinc-200 cursor-pointer"
                >
                  {isId ? "Tutup" : "Close"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveWeight}
                  className="w-2/3 h-11 rounded-xl bg-white text-zinc-950 text-xs font-geometric font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? isId
                      ? "Menyimpan..."
                      : "Saving..."
                    : isId
                      ? "Simpan"
                      : "Save"}
                </button>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}
    </>
  );
}
