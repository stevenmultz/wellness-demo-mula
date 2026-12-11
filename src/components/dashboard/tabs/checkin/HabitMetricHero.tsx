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
 * Compact 360° Radial Segmented Tick Ring for Tasks,
 * matching the Wellness Score dial aesthetic without stretching horizontally.
 */
export function HabitRingTickGauge({
  pct,
  tone,
}: {
  pct: number;
  tone: HabitMeterTone;
}) {
  const totalTicks = 24;
  const clampedPct = Math.max(0, Math.min(100, pct));
  const litTicks =
    clampedPct <= 0
      ? 0
      : Math.min(totalTicks, Math.max(1, Math.round((clampedPct / 100) * totalTicks)));
  const toneColor = resolveHabitToneColor(tone);
  const cx = 28;
  const cy = 28;
  const r = 25;

  return (
    <svg
      viewBox="0 0 56 56"
      className="w-12 h-12 shrink-0 text-zinc-950 dark:text-white overflow-visible"
      aria-hidden="true"
    >
      {Array.from({ length: totalTicks }, (_, idx) => {
        const deg = -90 + (idx / totalTicks) * 360;
        const rad = (deg * Math.PI) / 180;
        const isMajor = idx % 6 === 0;
        const innerR = isMajor ? r - 7 : r - 4.5;
        const x1 = cx + innerR * Math.cos(rad);
        const y1 = cy + innerR * Math.sin(rad);
        const x2 = cx + r * Math.cos(rad);
        const y2 = cy + r * Math.sin(rad);
        const isLit = idx < litTicks;

        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={isLit && toneColor ? toneColor : "currentColor"}
            strokeOpacity={isLit ? 0.96 : 0.18}
            strokeWidth={isMajor ? 2.1 : 1.5}
          />
        );
      })}
    </svg>
  );
}

/**
 * 3-Zone (Under | Ideal | Over) 180° Radial Arc Tick Dial for Sleep & Calories,
 * matching the Wellness Score radial instrument aesthetic.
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
  const totalTicks = 15; // 0..4 Under, 5..9 Ideal, 10..14 Over
  const toneColor = resolveHabitToneColor(tone);
  const activeIdx =
    zone === "none"
      ? -1
      : Math.max(0, Math.min(totalTicks - 1, Math.round(needlePos * (totalTicks - 1))));
  const cx = 36;
  const cy = 36;
  const r = 31;

  return (
    <svg
      viewBox="0 0 72 40"
      className="w-[62px] h-[34px] shrink-0 text-zinc-950 dark:text-white overflow-visible"
      aria-hidden="true"
    >
      {Array.from({ length: totalTicks }, (_, idx) => {
        const tickZone = idx <= 4 ? "under" : idx <= 9 ? "ideal" : "over";
        const isZoneBoundary = idx === 0 || idx === 5 || idx === 9 || idx === 14;
        const isPointer = idx === activeIdx;
        const isInActiveZone = zone !== "none" && tickZone === zone;

        const deg = -180 + (idx / (totalTicks - 1)) * 180;
        const rad = (deg * Math.PI) / 180;
        const innerR = isPointer
          ? r - 14
          : isInActiveZone
            ? isZoneBoundary
              ? r - 10
              : r - 8
            : isZoneBoundary
              ? r - 8.5
              : r - 5.5;
        const x1 = cx + innerR * Math.cos(rad);
        const y1 = cy + innerR * Math.sin(rad);
        const x2 = cx + r * Math.cos(rad);
        const y2 = cy + r * Math.sin(rad);

        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={(isPointer || isInActiveZone) && toneColor ? toneColor : "currentColor"}
            strokeOpacity={
              isPointer ? 1 : isInActiveZone ? 0.78 : isZoneBoundary ? 0.28 : 0.16
            }
            strokeWidth={isPointer ? 2.5 : isZoneBoundary ? 1.8 : 1.4}
          />
        );
      })}
    </svg>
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

      <div className={meter?.mode === "zone" ? "flex items-end justify-between gap-3 min-w-0" : "min-w-0"}>
        <div className="flex items-baseline gap-1 flex-wrap leading-none min-w-0">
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

        {meter?.mode === "zone" && (
          <HabitZoneTickGauge
            zone={meter.zone}
            needlePos={meter.needlePos}
            tone={meter.tone}
          />
        )}
      </div>

      {meter?.mode === "progress" ? (
        <div className="pt-0.5">
          <HabitProgressTickGauge pct={meter.pct} tone={meter.tone} />
        </div>
      ) : null}
    </div>
  );
}
