"use client";

export function BodyChatHero({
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
    <section className="w-full">
      {isLoading ? (
        <div
          className="glass-widget w-full p-5 sm:p-6 flex flex-col items-center justify-center"
          role="status"
          aria-label="Loading wellness score"
        >
          <div className="h-36 w-56 skeleton-block opacity-35" />
        </div>
      ) : (
        <div className="glass-widget w-full p-5 sm:p-6 select-none text-zinc-950 dark:text-white flex flex-col items-center justify-center space-y-3">
          <div className="w-full text-left">
            <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none">
              WELLNESS SCORE
            </span>
          </div>

          {/* Center Monochrome Speedometer Gauge */}
          <div
            role="progressbar"
            aria-valuenow={safePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Wellness Score ${safePercent}%`}
            className="relative w-[220px] h-[124px] mx-auto flex items-center justify-center"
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

            {/* Center Score inside semi-circle */}
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-1 text-center">
              <div className="text-4xl sm:text-5xl font-geometric font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-white drop-shadow-sm leading-none">
                {safePercent}
                <span className="text-lg sm:text-xl font-geometric font-medium text-zinc-500 dark:text-white/75 ml-0.5">%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
