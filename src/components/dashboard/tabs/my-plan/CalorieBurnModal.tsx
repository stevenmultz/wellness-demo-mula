"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, X } from "lucide-react";
import {
  computeExtraWorkoutKcal,
  type ExtraWorkoutPreset,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { ExtraWorkoutDTO } from "../../types";
import { getModalPortalRoot } from "../shared";

type ActivityType = ExtraWorkoutPreset["id"];

const ACTIVITIES: ReadonlyArray<{ id: ActivityType; label: string }> = [
  { id: "run", label: "Run / Jog" },
  { id: "strength", label: "Strength" },
  { id: "hiit", label: "HIIT" },
  { id: "cycling", label: "Cycling" },
  { id: "swim", label: "Swim" },
  { id: "mobility", label: "Mobility" },
  { id: "custom", label: "Custom" },
];

export function CalorieBurnModal({
  open,
  logDate,
  workouts,
  onClose,
  onAddExtraWorkout,
  onDeleteExtraWorkout,
}: {
  open: boolean;
  logDate: string;
  workouts: ExtraWorkoutDTO[];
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
  const [title, setTitle] = useState("");
  const [durationMins, setDurationMins] = useState("30");
  const [customKcal, setCustomKcal] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open || typeof document === "undefined") return null;

  const parsedMins = Math.max(1, Math.min(600, Math.round(Number(durationMins) || 30)));
  const estimatedKcal = computeExtraWorkoutKcal(activityType, parsedMins, null);

  const handleSave = async () => {
    if (busy || !onAddExtraWorkout) return;
    setBusy(true);
    try {
      const parsedCustom = customKcal.trim() ? Math.max(0, Math.round(Number(customKcal))) : null;
      const defaultLabel = ACTIVITIES.find((a) => a.id === activityType)?.label || "Workout";
      const ok = await onAddExtraWorkout({
        logDate,
        activityType,
        title: title.trim() || defaultLabel,
        durationMinutes: parsedMins,
        customKcal: parsedCustom,
        programDayId: null,
      });
      if (ok !== false) {
        setTitle("");
        setCustomKcal("");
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
      aria-label={isId ? "Catat Kalori Terbakar" : "Log Calorie Burn"}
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
              {isId ? "Catat Olahraga & Calorie Burn" : "Log Workout & Calorie Burn"}
            </h3>
            <p className="text-[11px] text-zinc-400">
              {isId
                ? "Pilih olahraga & durasi, atau isi kalori terbakar langsung."
                : "Choose your sport & duration, or enter burned kcal manually."}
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

        <div className="space-y-2.5">
          <input
            type="text"
            maxLength={60}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isId ? "Nama olahraga (opsional, mis. Padel / Lari)" : "Workout name (optional, e.g. Padel / Run)"}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.07] border border-white/10 text-sm text-white outline-none placeholder:text-zinc-500"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                {isId ? "Durasi (menit)" : "Duration (min)"}
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.07] border border-white/10 text-sm font-mono text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                {isId ? "Kalori Terbakar (kcal)" : "Burned (kcal)"}
              </label>
              <input
                type="number"
                min={0}
                max={3500}
                value={customKcal}
                onChange={(e) => setCustomKcal(e.target.value)}
                placeholder={`~${estimatedKcal}`}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.07] border border-white/10 text-sm font-mono text-white outline-none placeholder:text-zinc-500"
              />
            </div>
          </div>
        </div>

        {workouts.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {isId ? "Tercatat Hari Ini" : "Logged Today"}
            </span>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {workouts.map((w) => {
                const kcal = w.estimatedKcal ?? computeExtraWorkoutKcal(w.activityType, w.durationMinutes, null);
                return (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-white truncate block">{w.title}</span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {w.durationMinutes} min · {kcal} kcal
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
                );
              })}
            </div>
          </div>
        )}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 h-11 rounded-xl bg-white/[0.08] text-xs font-geometric font-semibold text-zinc-200 cursor-pointer"
          >
            {isId ? "Batal" : "Back"}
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
