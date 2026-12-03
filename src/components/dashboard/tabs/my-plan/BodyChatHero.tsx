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
  const hasStreak = streakDays > 0;

  // 240-degree monochrome segmented bar speedometer geometry (150deg to 390deg)
  const cx = 110;
  const cy = 96;
  const r = 78;
  const startDeg = 150;
  const sweepDeg = 240;
  const totalBars = 36;
  const litBars = Math.round((safePercent / 100) * totalBars);

  const polarToXY = (deg: number, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  return (
    <section className="w-full py-6 sm:py-9 px-2 flex flex-col items-center text-center space-y-5 sm:space-y-6">
      {/* Greeting */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="max-w-full px-3.5 py-1 rounded-full hover:bg-white/10 active:opacity-80 transition cursor-pointer"
      >
        <p className="text-sm sm:text-base font-geometric font-medium tracking-tight text-white/85 drop-shadow-sm truncate">
          Hi, <span className="font-semibold text-white">{displayName}</span>
        </p>
      </button>

      {/* Monochrome Segmented Bar Speedometer Gauge (0-100%) */}
      {isLoading ? (
        <div className="space-y-3 py-3 flex flex-col items-center" role="status" aria-label="Loading wellness score">
          <div className="h-36 w-48 rounded-3xl skeleton-block opacity-35" />
        </div>
      ) : (
        <div
          role="progressbar"
          aria-valuenow={safePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Wellness Score ${safePercent}%`}
          className="relative w-[224px] h-[164px] flex items-center justify-center select-none"
        >
          <svg
            viewBox="0 0 220 162"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {Array.from({ length: totalBars + 1 }, (_, idx) => {
              const barDeg = startDeg + (idx / totalBars) * sweepDeg;
              const isMajor = idx % 6 === 0;
              const inner = polarToXY(barDeg, isMajor ? r - 18 : r - 13);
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
                  strokeWidth={isMajor ? 3.2 : 2.3}
                  strokeLinecap="round"
                  style={
                    isLit
                      ? { filter: "drop-shadow(0 0 4px rgba(255,255,255,0.45))" }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          {/* Center Score & Label inside speedometer */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-5">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-white/75 drop-shadow-sm">
              Wellness Score
            </span>
            <div className="text-5xl sm:text-6xl font-geometric font-extralight tracking-tight tabular-nums text-white drop-shadow-sm leading-none mt-1">
              {safePercent}
              <span className="text-xl sm:text-2xl font-mono text-white/75 ml-0.5">%</span>
            </div>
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
            className={`streak-pill h-8 px-3.5 rounded-full backdrop-blur-md inline-flex items-center gap-1.5 text-xs font-geometric font-semibold transition-colors ${
              hasStreak
                ? "bg-gradient-to-r from-amber-400/25 via-orange-400/25 to-yellow-300/20 border border-amber-300/60 text-amber-100 shadow-[0_0_20px_-4px_rgba(251,191,36,0.5)]"
                : "bg-white/15 border border-white/20 text-zinc-300"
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
