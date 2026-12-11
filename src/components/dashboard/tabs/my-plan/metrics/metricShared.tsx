"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import type { MetricRating } from "@/wellness/utils/wellness-metrics";

// ─── Unified Primary Value + Bottom-Aligned Side-by-Side Delta Badge ─────────
export function MetricValueDisplay({
  value,
  unit,
  delta,
  deltaUnit ="%",
  showDelta = true,
  neutralDelta = false,
}: {
  value: string;
  unit?: string;
  delta?: number;
  deltaUnit?: string;
  showDelta?: boolean;
  neutralDelta?: boolean;
}) {
  return (
    <div className="flex items-end gap-2 flex-wrap">
      <div className="flex items-baseline gap-0.5">
        <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
          {value}
        </span>
        {unit && (
          <span className="text-[11px] font-geometric font-medium text-zinc-500 dark:text-zinc-400 leading-none">
            {unit}
          </span>
        )}
      </div>
      {showDelta && delta !== undefined && (
        <MetricDeltaBadge delta={delta} unit={deltaUnit} neutral={neutralDelta} />
      )}
    </div>
  );
}

// ─── MetricDeltaBadge (Small label-sized indicator, bottom-aligned next to value) ─
export function MetricDeltaBadge({
  delta,
  unit ="%",
  neutral = false,
}: {
  delta: number;
  unit?: string;
  neutral?: boolean;
}) {
  const absVal = Math.abs(delta);
  const label = `${absVal}${unit}`;

  if (neutral) {
    return (
      <span className="semantic-badge-box inline-flex items-center gap-0.5 px-1.5 py-[2.5px] border border-zinc-300 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] text-[10px] font-mono font-semibold text-zinc-700 dark:text-zinc-200 leading-[1.25] mb-[2px]">
        {delta > 0 && <ArrowUp className="w-2.5 h-2.5 stroke-[2.5] shrink-0" />}
        {delta < 0 && <ArrowDown className="w-2.5 h-2.5 stroke-[2.5] shrink-0" />}
        <span>{delta === 0 ? `0${unit}` : label}</span>
      </span>
    );
  }

  if (delta > 0) {
    return (
      <span className="semantic-badge-box inline-flex items-center gap-0.5 px-1.5 py-[2.5px] border border-[var(--semantic-green-border)] bg-[var(--semantic-green)] text-[10px] font-mono font-semibold text-white leading-[1.25] mb-[2px]">
        <ArrowUp className="w-2.5 h-2.5 stroke-[2.5] text-white shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="semantic-badge-box inline-flex items-center gap-0.5 px-1.5 py-[2.5px] border border-[var(--semantic-red-border)] bg-[var(--semantic-red)] text-[10px] font-mono font-semibold text-white leading-[1.25] mb-[2px]">
        <ArrowDown className="w-2.5 h-2.5 stroke-[2.5] text-white shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="semantic-badge-box inline-flex items-center gap-0.5 px-1.5 py-[2.5px] border border-zinc-300 dark:border-white/15 bg-white/70 dark:bg-white/[0.06] text-[10px] font-mono font-medium text-zinc-600 dark:text-zinc-300 leading-[1.25] mb-[2px]">
      <span>0{unit}</span>
    </span>
  );
}

// ─── Date Helper: "7 Nov 2026" ───────────────────────────────────────────────
export function formatMetricDate(
  unlockDate: string | undefined,
  dayNumber: number,
  currentDayNumber?: number
): string {
  const DAY_MS = 24 * 60 * 60 * 1000;
  let targetDate: Date | null = null;

  if (unlockDate) {
    const parsed = new Date(unlockDate);
    if (!isNaN(parsed.getTime())) {
      targetDate = parsed;
    }
  }

  if (!targetDate) {
    const baseDay = currentDayNumber && currentDayNumber > 0 ? currentDayNumber : 1;
    const diffDays = dayNumber - baseDay;
    targetDate = new Date(Date.now() + diffDays * DAY_MS);
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(targetDate);
}

// ─── Unified Metric Card Wrapper with Top-Right 90° Bookmark Indicator ───────
export function FlippableMetricCard({
  title,
  label,
  periodLabel,
  icon,
  valueSlot,
  status,
  frontClassName ="space-y-3",
  onClick,
  hideArrow = false,
  children,
}: {
  title: string;
  label?: ReactNode;
  periodLabel?: string;
  icon?: ReactNode;
  valueSlot?: ReactNode;
  status?: MetricRating;
  frontClassName?: string;
  onClick?: () => void;
  hideArrow?: boolean;
  children?: ReactNode;
}) {

  const badgeLabel =
    status === "good" ? "GOOD" : status === "avg" ? "AVG" : status === "bad" ? "BAD" : null;
  const badgeColorCls =
    status === "good"
      ? "bg-[var(--semantic-green)] text-white"
      : status === "avg"
        ? "bg-[var(--semantic-yellow)] text-white"
        : "bg-[var(--semantic-red)] text-white";

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === "") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`glass-widget relative overflow-hidden w-full h-full p-4 sm:p-5 ${
        onClick
          ? "cursor-pointer hover:opacity-95 active:scale-[0.99] transition select-none"
          : ""
      }`}
    >
      {badgeLabel && (
        <div
          aria-label={`Status: ${badgeLabel}`}
          title={`Status: ${badgeLabel}`}
          className={`semantic-badge-box absolute top-0 right-2.5 sm:right-3 w-5 sm:w-[22px] h-11 sm:h-12 flex items-center justify-center shadow-xs select-none pointer-events-none ${badgeColorCls}`}
          style={{
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
          }}
        >
          <span
            className="text-[8px] sm:text-[9px] font-mono font-bold tracking-[0.12em] uppercase leading-none pb-1.5"
            style={{ writingMode: "vertical-rl" }}
          >
            {badgeLabel}
          </span>
        </div>
      )}

      <div className={frontClassName}>
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 min-w-0 pr-7" title={title}>
            {icon && (
              <span className="text-zinc-900 dark:text-white shrink-0 flex items-center">
                {icon}
              </span>
            )}
            <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 truncate leading-none">
              {label ?? title}
            </span>
            {periodLabel && (
              <span className="text-[10px] font-mono font-normal text-zinc-400 dark:text-zinc-500 shrink-0 leading-none">
                {periodLabel}
              </span>
            )}
            {onClick && !hideArrow && (
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0 ml-auto" />
            )}
          </div>

          {valueSlot}
        </div>

        {children}
      </div>
    </div>
  );
}
