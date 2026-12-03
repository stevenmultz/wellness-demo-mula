"use client";

import { useId } from "react";
import { Flame } from "lucide-react";

function resolveSpeedometerColor(percent: number): string {
  if (percent >= 70) return "#10B981";
  if (percent >= 40) return "#F59E0B";
  return "#EF4444";
}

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
  const gradId = useId();
  const displayName = (userName || "Member").trim() || "Member";
  const safePercent = Math.max(0, Math.min(100, Math.round(healthPercent)));
  const hasStreak = streakDays > 0;
  const activeColor = resolveSpeedometerColor(safePercent);

  // 240-degree automotive speedometer arc geometry (from 150deg to 390deg in SVG screen coords)
  const cx = 110;
  const cy = 96;
  const r = 76;
  const startDeg = 150;
  const sweepDeg = 240;
  const currentDeg = startDeg + (safePercent / 100) * sweepDeg;

  const polarToXY = (deg: number, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (fromDeg: number, toDeg: number, radius = r) => {
    const start = polarToXY(fromDeg, radius);
    const end = polarToXY(toDeg, radius);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const trackPath = describeArc(startDeg, startDeg + sweepDeg);
  const progressPath = safePercent > 0 ? describeArc(startDeg, currentDeg) : "";
  const knobPos = polarToXY(currentDeg);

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

      {/* Automotive Speedometer Wellness Score Gauge (0-100%) */}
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
          className="relative w-[220px] h-[160px] flex items-center justify-center select-none"
        >
          <svg
            viewBox="0 0 220 162"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="48%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Radial speedometer ticks */}
            {Array.from({ length: 21 }, (_, idx) => {
              const tickDeg = startDeg + (idx / 20) * sweepDeg;
              const isMajor = idx % 5 === 0;
              const inner = polarToXY(tickDeg, isMajor ? r - 15 : r - 11);
              const outer = polarToXY(tickDeg, r - 7);
              const isLit = (idx / 20) * 100 <= safePercent && safePercent > 0;
              return (
                <line
                  key={idx}
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isLit ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.22)"}
                  strokeWidth={isMajor ? 2 : 1.25}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Background track arc */}
            <path
              d={trackPath}
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={10}
              strokeLinecap="round"
            />

            {/* Dynamic color gradient progress arc (0 to 100) */}
            {safePercent > 0 && (
              <path
                d={progressPath}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={10}
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 8px ${activeColor}66)`,
                }}
              />
            )}

            {/* Speedometer indicator knob */}
            <circle
              cx={knobPos.x}
              cy={knobPos.y}
              r={5.5}
              fill="#FFFFFF"
              stroke={activeColor}
              strokeWidth={2.5}
              style={{
                filter: `drop-shadow(0 0 6px ${activeColor})`,
              }}
            />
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
