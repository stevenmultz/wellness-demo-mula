"use client";

import { useEffect, useState } from "react";

const GOAL_LABELS: Record<string, { en: string; id: string }> = {
  cutting: { en: "LEAN / CUTTING", id: "CUTTING" },
  ideal: { en: "IDEAL ATHLETIC", id: "IDEAL ATLETIS" },
  bulking: { en: "BULKING / MUSCLE", id: "BULKING / OTOT" },
  maintain: { en: "MAINTAIN", id: "JAGA STABIL" },
};

export function BodyChatHero({
  isId,
  isLoading = false,
  userName,
  healthPercent = 0,
  joinedProgramsCount = 0,
  streakDays = 0,
  onOpenPrograms,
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
  const [goalId, setGoalId] = useState<string>("ideal");

  useEffect(() => {
    const syncGoal = () => {
      setGoalId(localStorage.getItem("zera-body-goal-id") || "ideal");
    };
    syncGoal();
    window.addEventListener("zera-body-goal-change", syncGoal);
    window.addEventListener("storage", syncGoal);
    return () => {
      window.removeEventListener("zera-body-goal-change", syncGoal);
      window.removeEventListener("storage", syncGoal);
    };
  }, []);

  const safePercent = Math.max(0, Math.min(100, Math.round(healthPercent)));
  const safeStreak = Math.max(0, Math.round(streakDays));
  const firstName = userName?.trim().split(/\s+/)[0] || (isId ? "Member" : "Member");
  const goalEntry = GOAL_LABELS[goalId] ?? GOAL_LABELS.ideal;
  const goalLabel = isId ? goalEntry.id : goalEntry.en;

  // Compact 180-degree semi-circle monochrome bar speedometer geometry (180deg to 360deg)
  const cx = 110;
  const cy = 104;
  const r = 82;
  const startDeg = 180;
  const sweepDeg = 180;
  const totalBars = 24;
  const litBars = Math.round((safePercent / 100) * totalBars);

  const polarToXY = (deg: number, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  return (
    <section className="w-full min-h-[260px] sm:min-h-[300px] py-10 sm:py-14 px-2 flex flex-col items-center justify-center">
      {isLoading ? (
        <div className="space-y-3 py-3 flex flex-col items-center" role="status" aria-label="Loading wellness score">
          <div className="h-36 w-64 skeleton-block opacity-35" />
        </div>
      ) : (
        <div className="relative w-full max-w-[360px] px-4 py-4 select-none text-zinc-950 dark:text-white space-y-5">
          {/* Minimalist Corner Brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-zinc-950/30 dark:border-white/30" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-zinc-950/30 dark:border-white/30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-zinc-950/30 dark:border-white/30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-zinc-950/30 dark:border-white/30" />

          {/* Top Row: Top-Left = Hi User, Top-Right = Goal */}
          <div className="flex items-start justify-between gap-3 text-left">
            <div className="min-w-0 space-y-1">
              <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
                HI
              </span>
              <span className="block text-sm font-geometric font-semibold uppercase tracking-[0.06em] text-zinc-950 dark:text-white truncate leading-none">
                {firstName}
              </span>
            </div>
            <div className="min-w-0 text-right space-y-1">
              <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
                GOAL
              </span>
              <span className="block text-sm font-geometric font-semibold uppercase tracking-[0.06em] text-zinc-950 dark:text-white truncate leading-none">
                {goalLabel}
              </span>
            </div>
          </div>

          {/* Center Monochrome Speedometer Gauge */}
          <div
            role="progressbar"
            aria-valuenow={safePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Wellness Score ${safePercent}%`}
            className="relative w-[220px] h-[126px] mx-auto flex items-center justify-center"
          >
            <svg
              viewBox="0 0 220 124"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {Array.from({ length: totalBars + 1 }, (_, idx) => {
                const barDeg = startDeg + (idx / totalBars) * sweepDeg;
                const isMajor = idx % 6 === 0;
                const inner = polarToXY(barDeg, isMajor ? r - 14 : r - 10);
                const outer = polarToXY(barDeg, r);
                const isLit = safePercent > 0 && idx <= litBars;
                return (
                  <line
                    key={idx}
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="currentColor"
                    strokeOpacity={isLit ? 0.96 : 0.18}
                    strokeWidth={isMajor ? 3 : 2.1}
                    style={
                      isLit
                        ? { filter: "drop-shadow(0 0 4px rgba(161,161,170,0.35))" }
                        : undefined
                    }
                  />
                );
              })}
            </svg>

            {/* Center Score + Label inside semi-circle */}
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-1 text-center">
              <div className="text-4xl sm:text-5xl font-geometric font-light tracking-tight tabular-nums text-zinc-950 dark:text-white drop-shadow-sm leading-none">
                {safePercent}
                <span className="text-lg sm:text-xl font-geometric font-medium text-zinc-500 dark:text-white/75 ml-0.5">%</span>
              </div>
              <span className="mt-1.5 text-[10px] font-geometric font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-white/80">
                WELLNESS SCORE
              </span>
            </div>
          </div>

          {/* Bottom Row: Bottom-Left = Streak, Bottom-Right = Active Program */}
          <div className="flex items-end justify-between gap-3 text-left">
            <div className="min-w-0 space-y-1">
              <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
                STREAK
              </span>
              <div className="flex items-baseline gap-1 leading-none">
                <span className="text-sm font-geometric font-semibold uppercase tracking-[0.06em] text-zinc-950 dark:text-white tabular-nums leading-none">
                  {safeStreak}
                </span>
                <span className="text-[10px] font-geometric font-medium uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 leading-none">
                  {isId ? "HARI" : safeStreak === 1 ? "DAY" : "DAYS"}
                </span>
              </div>
            </div>

            {onOpenPrograms ? (
              <button
                type="button"
                onClick={onOpenPrograms}
                className="min-w-0 text-right space-y-1 hover:opacity-80 transition cursor-pointer"
              >
                <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
                  ACTIVE COACHING
                </span>
                <div className="flex items-baseline justify-end gap-1 leading-none">
                  <span className="text-sm font-geometric font-semibold uppercase tracking-[0.06em] text-zinc-950 dark:text-white tabular-nums leading-none">
                    {joinedProgramsCount}
                  </span>
                  <span className="text-[10px] font-geometric font-medium uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 leading-none">
                    {isId ? "PROGRAM" : joinedProgramsCount === 1 ? "PROGRAM" : "PROGRAMS"}
                  </span>
                </div>
              </button>
            ) : (
              <div className="min-w-0 text-right space-y-1">
                <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
                  ACTIVE COACHING
                </span>
                <div className="flex items-baseline justify-end gap-1 leading-none">
                  <span className="text-sm font-geometric font-semibold uppercase tracking-[0.06em] text-zinc-950 dark:text-white tabular-nums leading-none">
                    {joinedProgramsCount}
                  </span>
                  <span className="text-[10px] font-geometric font-medium uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 leading-none">
                    {isId ? "PROGRAM" : joinedProgramsCount === 1 ? "PROGRAM" : "PROGRAMS"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
