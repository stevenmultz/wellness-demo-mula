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

  // Full 360-degree circular monochrome bar gauge geometry (starting 12 o'clock = -90deg)
  const cx = 90;
  const cy = 90;
  const r = 74;
  const startDeg = -90;
  const sweepDeg = 360;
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
    <section className="w-full">
      {isLoading ? (
        <div
          className="glass-widget glass-widget-info w-full p-5 sm:p-6 flex flex-col items-center justify-center"
          role="status"
          aria-label="Loading wellness score"
        >
          <div className="h-44 w-44 skeleton-block opacity-35" />
        </div>
      ) : (
        <div className="glass-widget glass-widget-info w-full p-5 sm:p-6 select-none text-zinc-950 dark:text-white flex flex-col items-center justify-center space-y-4">
          <div className="w-full text-left">
            <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none">
              WELLNESS SCORE
            </span>
          </div>

          {/* Full 360° Monochrome Circular Gauge */}
          <div
            role="progressbar"
            aria-valuenow={safePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Wellness Score ${safePercent}%`}
            className="relative w-[176px] h-[176px] mx-auto flex items-center justify-center"
          >
            <svg
              viewBox="0 0 180 180"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {Array.from({ length: totalBars }, (_, idx) => {
                const barDeg = startDeg + (idx / totalBars) * sweepDeg;
                const isMajor = idx % 9 === 0;
                const inner = polarToXY(barDeg, isMajor ? r - 13 : r - 9);
                const outer = polarToXY(barDeg, r);
                const isLit = safePercent > 0 && idx < litBars;
                return (
                  <line
                    key={idx}
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="currentColor"
                    strokeOpacity={isLit ? 0.96 : 0.16}
                    strokeWidth={isMajor ? 2.8 : 2}
                    style={
                      isLit
                        ? { filter: "drop-shadow(0 0 4px rgba(161,161,170,0.35))" }
                        : undefined
                    }
                  />
                );
              })}
            </svg>

            {/* Center Score inside full circle */}
            <div className="absolute inset-0 flex items-center justify-center text-center">
              <div className="text-4xl sm:text-5xl font-geometric font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-white leading-none">
                {safePercent}
                <span className="text-base sm:text-lg font-geometric font-medium text-[var(--ink-muted)] ml-0.5">%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
