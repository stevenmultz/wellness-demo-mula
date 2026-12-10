"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, X } from "lucide-react";
import { type ExtraWorkoutPreset } from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { ExtraWorkoutDTO } from "../../types";
import { getModalPortalRoot } from "../shared";

type ActivityType = ExtraWorkoutPreset["id"];

const ACTIVITIES: ReadonlyArray<{ id: ActivityType; label: string; defaultKcal: number }> = [
  { id: "run", label: "Run / Jog", defaultKcal: 300 },
  { id: "strength", label: "Strength", defaultKcal: 240 },
  { id: "hiit", label: "HIIT", defaultKcal: 340 },
  { id: "cycling", label: "Cycling", defaultKcal: 260 },
  { id: "swim", label: "Swim", defaultKcal: 320 },
  { id: "mobility", label: "Mobility", defaultKcal: 120 },
  { id: "custom", label: "Custom", defaultKcal: 200 },
];

export function CalorieBurnModal({
  open,
  logDate,
  workouts,
  stepsBurnKcal = 0,
  onClose,
  onAddExtraWorkout,
  onDeleteExtraWorkout,
}: {
  open: boolean;
  logDate: string;
  workouts: ExtraWorkoutDTO[];
  stepsBurnKcal?: number;
  onClose: () => void;
  onAddExtraWorkout?: (payload: {
    logDate: string;
    activityType: ActivityType;
    title: string;
    durationMinutes: number;
    customKcal?: number | null;
    programDayId?: string | null;
  }) => Promise<boolean | void>;
  onDeleteExtraWorkout?: (id: string, logDate: string) => Promise<void | boolean>;
}) {
  const { locale } = useLocale();
  const isId = locale === "id";
  const [activityType, setActivityType] = useState<ActivityType>("run");
  const [burnedKcal, setBurnedKcal] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open || typeof document === "undefined") return null;

  const selectedActivity = ACTIVITIES.find((a) => a.id === activityType) ?? ACTIVITIES[0];
  const trainingBurnKcal = workouts.reduce((sum, w) => sum + (w.estimatedKcal ?? 0), 0);
  const totalBurnKcal = stepsBurnKcal + trainingBurnKcal;

  const handleSave = async () => {
    if (busy || !onAddExtraWorkout) return;
    setBusy(true);
    try {
      const parsedKcal = burnedKcal.trim()
        ? Math.max(1, Math.min(3500, Math.round(Number(burnedKcal))))
        : selectedActivity.defaultKcal;
      const ok = await onAddExtraWorkout({
        logDate,
        activityType,
        title: selectedActivity.label,
        durationMinutes: 30,
        customKcal: parsedKcal,
        programDayId: null,
      });
      if (ok !== false) {
        setBurnedKcal("");
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isId ? "Catat Training" : "Log Training"}
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#121318] border border-white/10 p-5 sm:p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-geometric font-semibold text-white">
              Training
            </h3>
            <p className="text-[11px] text-zinc-400">
              {isId
                ? "Pilih jenis olahraga & isi kalori terbakar."
                : "Select sport type & enter calories burned."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Combined Calorie Lost Breakdown: Steps + Training = Total */}
        <div className="rounded-2xl bg-white/[0.05] p-3.5 grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="block text-[10px] font-mono uppercase text-zinc-400">Steps</span>
            <span className="text-xs font-mono font-semibold text-white tabular-nums">
              {stepsBurnKcal.toLocaleString("en-US")} kcal
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-mono uppercase text-zinc-400">Training</span>
            <span className="text-xs font-mono font-semibold text-white tabular-nums">
              {trainingBurnKcal.toLocaleString("en-US")} kcal
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-mono uppercase text-zinc-400">
              {isId ? "Total Lost" : "Total Lost"}
            </span>
            <span className="text-xs font-mono font-semibold text-[var(--semantic-green)] tabular-nums">
              {totalBurnKcal.toLocaleString("en-US")} kcal
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ACTIVITIES.map((act) => {
            const active = activityType === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setActivityType(act.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-geometric font-semibold transition cursor-pointer ${
                  active
                    ? "bg-white text-zinc-950"
                    : "bg-white/[0.06] text-zinc-300 hover:bg-white/10"
                }`}
              >
                {act.label}
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
            {isId ? "Kalori Terbakar (kcal)" : "Calories Burned (kcal)"}
          </label>
          <input
            type="number"
            min={1}
            max={3500}
            value={burnedKcal}
            onChange={(e) => setBurnedKcal(e.target.value)}
            placeholder={String(selectedActivity.defaultKcal)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.07] border border-white/10 text-base font-mono text-white outline-none placeholder:text-zinc-500"
          />
        </div>

        {workouts.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {isId ? "Tercatat Hari Ini" : "Logged Today"}
            </span>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {workouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-white truncate block">{w.title}</span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {w.estimatedKcal} kcal
                    </span>
                  </div>
                  {onDeleteExtraWorkout && (
                    <button
                      type="button"
                      onClick={() => void onDeleteExtraWorkout(w.id, logDate)}
                      aria-label="Delete workout"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-[var(--semantic-red)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 h-11 rounded-xl bg-white/[0.08] text-xs font-geometric font-semibold text-zinc-200 cursor-pointer"
          >
            {isId ? "Kembali" : "Back"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="w-2/3 h-11 rounded-xl bg-white text-zinc-950 text-xs font-geometric font-semibold cursor-pointer disabled:opacity-50"
          >
            {busy ? (isId ? "Menyimpan..." : "Saving...") : isId ? "Simpan" : "Save"}
          </button>
        </div>
      </div>
    </div>,
    getModalPortalRoot()
  );
}
