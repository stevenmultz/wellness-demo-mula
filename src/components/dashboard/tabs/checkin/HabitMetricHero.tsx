"use client";

export type HabitMeterTone = "green" | "orange" | "red" | "muted";

export type HabitTileIndicator =
  | {
      mode: "zone";
      zone: "none" | "under" | "ideal" | "over";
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

export function HabitBarometerSvg({
  zone,
  needlePos,
  tone,
}: {
  zone: "none" | "under" | "ideal" | "over";
  needlePos: number;
  tone: HabitMeterTone;
}) {
  const angleDeg = 180 + needlePos * 180;
  const rad = (angleDeg * Math.PI) / 180;
  const nx = 26 + 15 * Math.cos(rad);
  const ny = 26 + 15 * Math.sin(rad);
  const toneColor = resolveHabitToneColor(tone);
  const needleColor = toneColor ?? "currentColor";
  const needleOpacity = zone === "none" ? 0.3 : 0.95;

  return (
    <svg
      viewBox="0 0 52 30"
      className="w-12 h-7 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M 6 26 A 20 20 0 0 1 16 8.68"
        fill="none"
        stroke={zone === "under" && toneColor ? toneColor : "currentColor"}
        strokeOpacity={zone === "under" ? 0.95 : 0.18}
        strokeWidth={3}
      />
      <path
        d="M 18.4 7.5 A 20 20 0 0 1 33.6 7.5"
        fill="none"
        stroke={zone === "ideal" && toneColor ? toneColor : "currentColor"}
        strokeOpacity={zone === "ideal" ? 0.95 : 0.18}
        strokeWidth={3}
      />
      <path
        d="M 36 8.68 A 20 20 0 0 1 46 26"
        fill="none"
        stroke={zone === "over" && toneColor ? toneColor : "currentColor"}
        strokeOpacity={zone === "over" ? 0.95 : 0.18}
        strokeWidth={3}
      />
      <line
        x1={26}
        y1={26}
        x2={nx}
        y2={ny}
        stroke={needleColor}
        strokeOpacity={needleOpacity}
        strokeWidth={1.8}
      />
      <circle
        cx={26}
        cy={26}
        r={2.2}
        fill={needleColor}
        fillOpacity={needleOpacity}
      />
    </svg>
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
  const toneColor = resolveHabitToneColor(meter?.tone);

  return (
    <div className="glass-widget w-full p-4 sm:p-5 flex flex-col justify-between gap-2.5 text-left">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 leading-none truncate">
          {title}
        </span>
        {meter?.mode === "zone" && meter.zone !== "none" ? (
          <span
            style={toneColor ? { color: toneColor } : undefined}
            className="text-[9px] font-mono font-semibold uppercase tracking-wider leading-none shrink-0"
          >
            {meter.zone}
          </span>
        ) : meter?.mode === "progress" && meter.pct > 0 ? (
          <span
            style={toneColor ? { color: toneColor } : undefined}
            className="text-[9px] font-mono font-semibold uppercase tracking-wider leading-none shrink-0 tabular-nums"
          >
            {meter.overLabel ?? `${meter.pct}%`}
          </span>
        ) : null}
      </div>

      <div className="flex items-end justify-between gap-2 min-w-0">
        <div className="flex items-baseline gap-1 flex-wrap leading-none">
          <span className="inline-flex items-baseline gap-0.5">
            <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
              {valueParts.num}
            </span>
            {valueParts.unit && (
              <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                {valueParts.unit}
              </span>
            )}
          </span>
          {valueParts.num2 !== undefined && (
            <span className="inline-flex items-baseline gap-0.5">
              <span className="text-2xl sm:text-[26px] font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                {valueParts.num2}
              </span>
              {valueParts.unit2 && (
                <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
                  {valueParts.unit2}
                </span>
              )}
            </span>
          )}
        </div>

        {meter?.mode === "zone" && (
          <HabitBarometerSvg
            zone={meter.zone}
            needlePos={meter.needlePos}
            tone={meter.tone}
          />
        )}
      </div>

      {meter?.mode === "progress" && (
        <div
          aria-hidden="true"
          className="w-full h-[3px] bg-zinc-950/15 dark:bg-white/15 overflow-hidden"
        >
          <div
            style={{
              width: `${meter.pct}%`,
              backgroundColor: toneColor ?? "transparent",
            }}
            className="h-full transition-[width,background-color] duration-300"
          />
        </div>
      )}
    </div>
  );
}
