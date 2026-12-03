"use client";

import { Flame } from "lucide-react";

export function BodyChatHero({
  isId,
  isLoading = false,
  userName,
  healthPercent = 0,
  streakDays = 0,
  onOpenProfile,
}: {
  isId: boolean;
  isLoading?: boolean;
  userName?: string | null;
  healthPercent?: number;
  joinedProgramsCount?: number;
  streakDays?: number;
  graceDaysRemaining?: number;
  onOpenProfile?: () => void;
  onOpenPrograms?: () => void;
}) {
  const displayName = (userName || "Member").trim() || "Member";
  const safePercent = Math.max(0, Math.min(100, Math.round(healthPercent)));

  return (
    <section className="w-full py-8 sm:py-12 px-2 flex flex-col items-center text-center space-y-6 sm:space-y-7">
      {/* Greeting */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="max-w-full px-3.5 py-1 rounded-full hover:bg-white/50 active:opacity-80 transition cursor-pointer"
      >
        <p className="text-sm sm:text-base font-geometric font-medium tracking-tight text-zinc-700 truncate">
          Hi, <span className="font-semibold text-zinc-950">{displayName}</span>
        </p>
      </button>

      {/* Centered Wellness Score */}
      <div className="space-y-3">
        <span className="text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.22em] text-zinc-500 block">
          Wellness Score
        </span>
        {isLoading ? (
          <div className="space-y-3 py-1" role="status" aria-label="Loading wellness score">
            <div className="h-14 w-32 mx-auto rounded-2xl skeleton-block" />
            <div className="w-44 mx-auto h-1.5 rounded-full skeleton-block" />
          </div>
        ) : (
          <>
            <div className="text-6xl sm:text-7xl font-geometric font-extralight tracking-tight tabular-nums text-zinc-950 leading-none">
              {safePercent}
              <span className="text-2xl sm:text-3xl font-mono text-zinc-500 ml-1">%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={safePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Wellness Score ${safePercent}%`}
              className="w-44 mx-auto h-1.5 rounded-full bg-zinc-900/10 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-zinc-950 transition-all duration-300"
                style={{ width: `${safePercent}%` }}
              />
            </div>
          </>
        )}
      </div>

      {/* Minimalist Streak Pill (without grace text) */}
      {isLoading ? (
        <div className="flex items-center justify-center pt-1">
          <div className="h-8 w-28 rounded-full skeleton-block" />
        </div>
      ) : (
        <div className="flex items-center justify-center pt-1">
          <span className="glass-widget h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-geometric font-semibold text-zinc-900">
            <Flame
              className={`w-3.5 h-3.5 shrink-0 ${
                streakDays > 0 ? "text-zinc-900 fill-zinc-900" : "text-zinc-400"
              }`}
            />
            <span className="font-mono tabular-nums">{streakDays}</span>
            <span>
              {isId
                ? "Hari Streak"
                : streakDays === 1
                  ? "Day Streak"
                  : "Days Streak"}
            </span>
          </span>
        </div>
      )}
    </section>
  );
}
