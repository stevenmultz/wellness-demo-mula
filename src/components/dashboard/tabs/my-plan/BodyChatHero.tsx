"use client";

export function BodyChatHero({
  isId,
  isLoading = false,
  healthPercent = 0,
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
    <section className="w-full min-h-[260px] sm:min-h-[300px] py-12 sm:py-16 px-2 flex flex-col items-center justify-center text-center space-y-4 sm:space-y-5">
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
          className="relative w-[220px] h-[126px] flex items-center justify-center select-none text-zinc-950 dark:text-white"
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
                  strokeLinecap="round"
                  style={
                    isLit
                      ? { filter: "drop-shadow(0 0 4px rgba(161,161,170,0.35))" }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          {/* Center Score + Label inside semi-circle (Urbanist font-geometric) */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <div className="text-4xl sm:text-5xl font-geometric font-light tracking-tight tabular-nums text-zinc-950 dark:text-white drop-shadow-sm leading-none">
              {safePercent}
              <span className="text-lg sm:text-xl font-geometric font-medium text-zinc-950/70 dark:text-white/75 ml-0.5">%</span>
            </div>
            <span className="mt-1.5 text-[11px] font-geometric font-semibold uppercase tracking-[0.14em] text-zinc-600 dark:text-white/80 drop-shadow-sm">
              Wellness Score
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
