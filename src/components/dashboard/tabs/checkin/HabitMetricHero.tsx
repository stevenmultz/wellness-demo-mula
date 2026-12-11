"use client";

export type HabitMeterTone = "green" | "orange" | "red" | "muted";

export type HabitTileIndicator =
  | {
      mode: "zone";
      zone: "none" | "under" | "ideal" | "over";
      /** Normalized 0..1 position along the 3-zone tick scale */
      needlePos: number;
      tone: HabitMeterTone;
    }
  | {
      mode: "progress";
      pct: number;
      tone: HabitMeterTone;
      overLabel?: string;
    };

export interface HabitValueParts {
  num: string;
  unit?: string;
  num2?: string;
  unit2?: string;
}

export function resolveHabitToneColor(tone: HabitMeterTone | undefined): string | undefined {
  if (tone === "green") return "var(--semantic-green-dot)";
  if (tone === "orange") return "var(--semantic-orange-dot)";
  if (tone === "red") return "var(--semantic-red-dot)";
  return undefined;
}

/**
 * 3-Zone (Under | Ideal | Over) Precision Tick Scale for Sleep & Calories,
 * matching the segmented tick-line aesthetic of the Wellness Score circular gauge.
 */
export function HabitZoneTickGauge({
  zone,
  needlePos,
  tone,
}: {
  zone: "none" | "under" | "ideal" | "over";
  needlePos: number;
  tone: HabitMeterTone;
}) {
  const totalTicks = 21; // indices 0..20 -> Under (0..6), Ideal (7..13), Over (14..20)
  const toneColor = resolveHabitToneColor(tone);
  const activeIdx =
    zone === "none"
      ? -1
      : Math.max(0, Math.min(totalTicks - 1, Math.round(needlePos * (totalTicks - 1))));

  return (
    <div
      aria-hidden="true"
      className="w-full flex items-end justify-between gap-[2px] h-3.5 text-zinc-950 dark:text-white"
    >
      {Array.from({ length: totalTicks }, (_, idx) => {
        const tickZone = idx <= 6 ? "under" : idx <= 13 ? "ideal" : "over";
        const isZoneBoundary = idx === 0 || idx === 7 || idx === 13 || idx === 20;
        const isPointer = idx === activeIdx;
        const isInActiveZone = zone !== "none" && tickZone === zone;

        return (
          <span
            key={idx}
            style={
              (isPointer || isInActiveZone) && toneColor
                ? { backgroundColor: toneColor }
                : undefined
            }
            className={`w-[2px] transition-colors ${
              isPointer
                ? "h-3.5 opacity-100"
                : isInActiveZone
                  ? isZoneBoundary
                    ? "h-3 opacity-85"
                    : "h-2 opacity-70"
                  : isZoneBoundary
                    ? "h-2.5 bg-zinc-950/25 dark:bg-white/25"
                    : "h-1.5 bg-zinc-950/15 dark:bg-white/15"
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * 0 -> 100% Precision Tick Progress Meter for Water & Steps,
 * matching the segmented tick-line aesthetic of the Wellness Score circular gauge.
 */
export function HabitProgressTickGauge({
  pct,
  tone,
}: {
  pct: number;
  tone: HabitMeterTone;
}) {
  const totalTicks = 20;
  const litTicks = pct <= 0 ? 0 : Math.min(totalTicks, Math.max(1, Math.round((pct / 100) * totalTicks)));
  const toneColor = resolveHabitToneColor(tone);

  return (
    <div
      aria-hidden="true"
      className="w-full flex items-end justify-between gap-[2px] h-3.5 text-zinc-950 dark:text-white"
    >
      {Array.from({ length: totalTicks }, (_, idx) => {
        const isLit = idx < litTicks;
        const isMajor = idx === 0 || idx === 4 || idx === 9 || idx === 14 || idx === 19;

        return (
          <span
            key={idx}
            style={isLit && toneColor ? { backgroundColor: toneColor } : undefined}
            className={`w-[2px] transition-colors ${
              isLit
                ? isMajor
                  ? "h-3.5 opacity-100"
                  : "h-2.5 opacity-90"
                : isMajor
                  ? "h-2.5 bg-zinc-950/25 dark:bg-white/25"
                  : "h-1.5 bg-zinc-950/15 dark:bg-white/15"
            }`}
          />
        );
      })}
    </div>
  );
}

/** Shared summary widget card rendered at the top of Sleep, Calorie, Water, and Steps detail pages */
export function HabitMetricHero({
  title,
  valueParts,
  meter,
}: {
  title: string;
  valueParts: HabitValueParts;
  meter?: HabitTileIndicator;
}) {
  return (
    <div className="glass-widget w-full p-4 sm:p-5 flex flex-col justify-between gap-2.5 text-left">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none truncate">
          {title}
        </span>
      </div>

      <div className="min-w-0">
        <div className="flex items-baseline gap-1 flex-wrap leading-none">
          <span className="inline-flex items-baseline gap-0.5">
            <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
              {valueParts.num}
            </span>
            {valueParts.unit && (
              <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                {valueParts.unit}
              </span>
            )}
          </span>
          {valueParts.num2 !== undefined && (
            <span className="inline-flex items-baseline gap-0.5">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                {valueParts.num2}
              </span>
              {valueParts.unit2 && (
                <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                  {valueParts.unit2}
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      {meter?.mode === "zone" ? (
        <div className="pt-0.5">
          <HabitZoneTickGauge
            zone={meter.zone}
            needlePos={meter.needlePos}
            tone={meter.tone}
          />
        </div>
      ) : meter?.mode === "progress" ? (
        <div className="pt-0.5">
          <HabitProgressTickGauge pct={meter.pct} tone={meter.tone} />
        </div>
      ) : null}
    </div>
  );
}
