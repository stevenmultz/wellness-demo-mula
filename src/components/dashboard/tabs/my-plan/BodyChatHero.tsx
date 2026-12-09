"use client";

import { Flame } from "lucide-react";

export function BodyChatHero({
  isId,
  isLoading = false,
  healthPercent = 0,
  streakDays = 0,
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
  const safePercent = Math.max(0, Math.min(100, Math.round(healthPercent)));
  const hasStreak = streakDays > 0;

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
    <section className="w-full py-5 sm:py-8 px-2 flex flex-col items-center text-center space-y-4 sm:space-y-5">
      {/* Compact Monochrome Segmented Bar Speedometer Gauge (0-100%) */}
      {isLoading ? (
        <div className="space-y-3 py-3 flex flex-col items-center" role="status" aria-label="Loading wellness score">
          <div className="h-32 w-52 rounded-3xl skeleton-block opacity-35" />
        </div>
      ) : (
        <div
          role="progressbar"
          aria-valuenow={safePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Wellness Score ${safePercent}%`}
          className="relative w-[220px] h-[126px] flex items-center justify-center select-none"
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
                  stroke={isLit ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.2)"}
                  strokeWidth={isMajor ? 3 : 2.1}
                  strokeLinecap="round"
                  style={
                    isLit
                      ? { filter: "drop-shadow(0 0 4px rgba(255,255,255,0.4))" }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          {/* Center Score + Label inside semi-circle (Urbanist font-geometric) */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <div className="text-4xl sm:text-5xl font-geometric font-light tracking-tight tabular-nums text-white drop-shadow-sm leading-none">
              {safePercent}
              <span className="text-lg sm:text-xl font-geometric font-medium text-white/75 ml-0.5">%</span>
            </div>
            <span className="mt-1.5 text-[11px] font-geometric font-semibold uppercase tracking-[0.14em] text-white/80 drop-shadow-sm">
              Wellness Score
            </span>
          </div>
        </div>
      )}

      {/* Streak Pill: Gray when 0, Solar when > 0 */}
      {isLoading ? (
        <div className="flex items-center justify-center">
          <div className="h-8 w-28 rounded-full skeleton-block opacity-35" />
        </div>
      ) : (
        <div className="flex items-center justify-center">
          <span
            className={`streak-pill h-8 px-3.5 rounded-full border-0 backdrop-blur-md inline-flex items-center gap-1.5 text-xs font-geometric font-semibold transition-colors ${
              hasStreak
                ? "bg-gradient-to-r from-amber-400/25 via-orange-400/25 to-yellow-300/20 text-amber-100 shadow-[0_0_20px_-4px_rgba(251,191,36,0.5)]"
                : "bg-white/15 text-zinc-300"
            }`}
          >
            <Flame
              className={`w-3.5 h-3.5 shrink-0 ${
                hasStreak ? "text-amber-300 fill-amber-400" : "text-zinc-400"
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
