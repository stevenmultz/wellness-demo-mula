"use client";

export function BodyChatHero({
  isLoading = false,
  healthPercent = 0,
  streakDays = 0,
  joinedProgramsCount = 0,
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
  const safeStreak = Math.max(0, Math.round(streakDays));

  // Cockpit HUD 180-degree semi-circle monochrome bar speedometer geometry (180deg to 360deg)
  const cx = 160;
  const cy = 118;
  const r = 82;
  const startDeg = 180;
  const sweepDeg = 180;
  const totalBars = 24;
  const litBars = Math.round((safePercent / 100) * totalBars);
  const hudStatus =
    safePercent >= 80 ? "OPTIMAL" : safePercent >= 45 ? "NOMINAL" : "STANDBY";

  const polarToXY = (deg: number, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const outerLeft = polarToXY(180, 104);
  const outerRight = polarToXY(360, 104);

  return (
    <section className="w-full min-h-[260px] sm:min-h-[300px] py-10 sm:py-14 px-2 flex flex-col items-center justify-center text-center">
      {/* Fighter-Jet Cockpit HUD Gauge & Telemetry */}
      {isLoading ? (
        <div className="space-y-3 py-3 flex flex-col items-center" role="status" aria-label="Loading wellness score">
          <div className="h-36 w-64 skeleton-block opacity-35" />
        </div>
      ) : (
        <div className="relative w-full max-w-[330px] px-4 py-4 select-none text-zinc-950 dark:text-white">
          {/* Sharp HUD Corner Reticle Brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-zinc-950/35 dark:border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-zinc-950/35 dark:border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-zinc-950/35 dark:border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-zinc-950/35 dark:border-white/35" />

          {/* Top Cockpit Telemetry Header */}
          <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-[0.16em] text-zinc-500 dark:text-white/50 mb-1">
            <span>HUD // SYS-01</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 ${
                  safePercent > 0
                    ? "bg-[var(--semantic-green-dot)]"
                    : "bg-zinc-400 dark:bg-white/30"
                }`}
              />
              {hudStatus}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={safePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Wellness Score ${safePercent}%`}
            className="relative w-full h-[142px] flex items-center justify-center"
          >
            <svg
              viewBox="0 0 320 140"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {/* Outer Dashed Range Ring */}
              <path
                d={`M ${outerLeft.x} ${outerLeft.y} A 104 104 0 0 1 ${outerRight.x} ${outerRight.y}`}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.18}
                strokeWidth={0.9}
                strokeDasharray="2 5"
              />

              {/* Outer Horizon Pitch Ladder Wings (Left & Right) */}
              <line x1="12" y1={cy} x2="50" y2={cy} stroke="currentColor" strokeOpacity={0.28} strokeWidth={0.9} />
              <line x1="12" y1={cy - 6} x2="12" y2={cy + 2} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.9} />
              <line x1="28" y1={cy - 4} x2="28" y2={cy} stroke="currentColor" strokeOpacity={0.25} strokeWidth={0.8} />

              <line x1="270" y1={cy} x2="308" y2={cy} stroke="currentColor" strokeOpacity={0.28} strokeWidth={0.9} />
              <line x1="308" y1={cy - 6} x2="308" y2={cy + 2} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.9} />
              <line x1="292" y1={cy - 4} x2="292" y2={cy} stroke="currentColor" strokeOpacity={0.25} strokeWidth={0.8} />

              {/* Left & Right Pitch Angle Micro-Ticks */}
              <line x1="22" y1={cy - 26} x2="34" y2={cy - 26} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.8} />
              <line x1="286" y1={cy - 26} x2="298" y2={cy - 26} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.8} />
              <line x1="32" y1={cy - 52} x2="42" y2={cy - 52} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.8} />
              <line x1="278" y1={cy - 52} x2="288" y2={cy - 52} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.8} />

              {/* Fine Compass Degree Ticks */}
              {Array.from({ length: 13 }, (_, idx) => {
                const deg = 180 + idx * 15;
                const p1 = polarToXY(deg, 92);
                const p2 = polarToXY(deg, idx % 3 === 0 ? 99 : 95);
                return (
                  <line
                    key={`tick-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="currentColor"
                    strokeOpacity={idx % 3 === 0 ? 0.4 : 0.2}
                    strokeWidth={0.9}
                  />
                );
              })}

              {/* Top 12-o'clock Target Pointer Chevron */}
              <polygon
                points={`${cx},${cy - 101} ${cx - 3.5},${cy - 108} ${cx + 3.5},${cy - 108}`}
                fill="currentColor"
                fillOpacity={0.55}
              />

              {/* Main 24-Segment Monochrome Speedometer */}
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
                    strokeOpacity={isLit ? 0.96 : 0.16}
                    strokeWidth={isMajor ? 2.6 : 1.8}
                    style={
                      isLit
                        ? { filter: "drop-shadow(0 0 4px rgba(161,161,170,0.35))" }
                        : undefined
                    }
                  />
                );
              })}

              {/* Base Crosshair Line */}
              <line x1={cx - 64} y1={cy + 8} x2={cx - 42} y2={cy + 8} stroke="currentColor" strokeOpacity={0.2} strokeWidth={0.8} />
              <line x1={cx + 42} y1={cy + 8} x2={cx + 64} y2={cy + 8} stroke="currentColor" strokeOpacity={0.2} strokeWidth={0.8} />
            </svg>

            {/* Center Score + Label inside semi-circle */}
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-3">
              <div className="text-4xl sm:text-5xl font-geometric font-light tracking-tight tabular-nums text-zinc-950 dark:text-white drop-shadow-sm leading-none">
                {safePercent}
                <span className="text-base sm:text-lg font-geometric font-medium text-zinc-500 dark:text-white/70 ml-0.5">%</span>
              </div>
              <span className="mt-1.5 text-[10px] font-geometric font-semibold uppercase tracking-[0.16em] text-zinc-500 dark:text-white/75">
                WELLNESS SCORE
              </span>
            </div>
          </div>

          {/* Bottom Cockpit Telemetry Strip: Streak & Active Units */}
          <div className="mt-1 pt-2 border-t border-zinc-950/12 dark:border-white/12 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-white/55">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-zinc-400 dark:text-white/35">STRK</span>
              <span className="font-semibold text-zinc-950 dark:text-white tabular-nums">
                {safeStreak}D
              </span>
            </span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-white/20">
              +
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="text-zinc-400 dark:text-white/35">UNIT</span>
              <span className="font-semibold text-zinc-950 dark:text-white tabular-nums">
                {String(joinedProgramsCount).padStart(2, "0")}
              </span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
