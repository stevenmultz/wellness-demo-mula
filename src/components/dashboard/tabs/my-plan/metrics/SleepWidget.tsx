"use client";

import { useId, useState } from "react";
import { rateSleepMinutes } from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FillMoonIcon } from "../../sharedFillIcons";
import { calcSleepMins, formatSleepHours, type PlanDay } from "../myPlanUtils";
import { FlippableMetricCard, MetricDeltaBadge, MetricValueDisplay, formatMetricDate } from "./metricShared";

// ─── 3. Sleep Widget (Line Chart Interactive, Delta in Minutes) ──────────────
export function SleepWidget({
  days,
  deltaMins = 0,
  currentDayNumber,
  onClick,
}: {
  days: PlanDay[];
  deltaMins?: number;
  currentDayNumber?: number;
  onClick?: () => void;
}) {
  const [selectedDayNum, setSelectedDayNum] = useState<number | null>(null);

  const MAX_POINTS = 30;
  const todayDayNum =
    currentDayNumber && currentDayNumber > 0 ? currentDayNumber : Number.MAX_SAFE_INTEGER;
  const sorted = [...days]
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .slice(-MAX_POINTS);

  const sleepData = sorted.map((d) => ({
    day: d.dayNumber,
    mins: calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime),
    unlockDate: d.unlockDate,
    bedtime: d.userProgress?.bedtime,
    wakeTime: d.userProgress?.wakeTime,
  }));

  const CEILING = 600; // 10h ceiling
  const TARGET = 450; // 7h 30m target

  const validSleeps = sleepData.filter((s) => s.day <= todayDayNum && s.mins > 0);
  const avgMins =
    validSleeps.length > 0
      ? Math.round(validSleeps.reduce((acc, s) => acc + s.mins, 0) / validSleeps.length)
      : 0;

  // Chart coordinates
  const svgW = 400;
  const svgH = 64;
  const padX = 10;
  const padY = 8;
  const usableW = svgW - padX * 2;
  const usableH = svgH - padY * 2;

  const points = sleepData.map((s, idx) => {
    const x =
      sleepData.length > 1
        ? padX + (idx / (sleepData.length - 1)) * usableW
        : svgW / 2;
    const clampedMins = Math.max(0, Math.min(CEILING, s.mins));
    const y = svgH - padY - (clampedMins / CEILING) * usableH;
    return {
      x,
      y,
      mins: s.mins,
      day: s.day,
      unlockDate: s.unlockDate,
      bedtime: s.bedtime,
      wakeTime: s.wakeTime,
    };
  });

  // Connect ONLY logged sleep points (prevents fake 0h spikes on unlogged/rest/future days)
  const loggedPoints = points.filter((pt) => pt.mins > 0);
  const pathD = loggedPoints.reduce((acc, pt, idx) => {
    return idx === 0
      ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
      : `${acc} L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, "");

  const areaD =
    loggedPoints.length >= 2
      ? `${pathD} L ${loggedPoints[loggedPoints.length - 1].x.toFixed(1)} ${svgH - padY} L ${loggedPoints[0].x.toFixed(1)} ${svgH - padY} Z`
      : "";

  const targetY = (svgH - padY - (TARGET / CEILING) * usableH).toFixed(1);
  const baselineY = (svgH - padY).toFixed(1);
  const flatBaselineD = `M ${padX.toFixed(1)} ${baselineY} L ${(svgW - padX).toFixed(1)} ${baselineY}`;

  const selectedPoint = points.find((pt) => pt.day === selectedDayNum) || null;
  const avgHours = avgMins > 0 ? Math.floor(avgMins / 60) : 0;
  const avgRemMins = avgMins > 0 ? Math.round(avgMins % 60) : 0;

  const sleepStatus = rateSleepMinutes(avgMins);

  return (
    <FlippableMetricCard
      title="Sleep Average"
      periodLabel="/ mo"
      icon={<FillMoonIcon />}
      status={sleepStatus}
      frontClassName="space-y-3.5"
      onClick={onClick}
      valueSlot={
        validSleeps.length === 0 ? (
          <div className="flex items-end gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-[1.08]">
              —
            </span>
          </div>
        ) : (
          <div className="flex items-end gap-2 flex-wrap">
            <div className="flex items-baseline gap-1.5">
              <span className="inline-flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-[1.08]">
                  {avgHours}
                </span>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 leading-normal">
                  hour
                </span>
              </span>
              <span className="inline-flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums leading-[1.08]">
                  {avgRemMins}
                </span>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 leading-normal">
                  min
                </span>
              </span>
            </div>
            {validSleeps.length >= 2 && (
              <MetricDeltaBadge delta={deltaMins} unit=" min" />
            )}
          </div>
        )
      }
    >

      {/* Body: Line Chart (Always shown — renders clean straight flat line when no data yet) */}
      <div className="space-y-2.5 pt-1">
        <div className="w-full h-16">
          <svg
            className="w-full h-full overflow-visible"
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="sleepAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="currentColor"
                  className="text-zinc-900/15 dark:text-white/20"
                />
                <stop
                  offset="100%"
                  stopColor="currentColor"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            <line
              x1={padX}
              y1={targetY}
              x2={svgW - padX}
              y2={targetY}
              className="stroke-zinc-400/60 dark:stroke-white/20"
              strokeWidth="1"
              strokeDasharray="4 3"
            />

            {validSleeps.length === 0 ? (
              <path
                d={flatBaselineD}
                fill="none"
                className="stroke-zinc-900/40 dark:stroke-white/40 transition-all duration-300"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <>
                {areaD && <path d={areaD} fill="url(#sleepAreaGrad)" />}

                {pathD && (
                  <path
                    d={pathD}
                    fill="none"
                    className="stroke-zinc-900 dark:stroke-white transition-all duration-300"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {points.map((pt) => {
                  if (pt.mins === 0) return null;
                  const isGood = pt.mins >= TARGET;
                  const isSelected = selectedDayNum === pt.day;

                  return (
                    <g
                      key={pt.day}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDayNum((prev) => (prev === pt.day ? null : pt.day));
                      }}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                      {isSelected && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6.5}
                          className="fill-none stroke-2 stroke-zinc-950 dark:stroke-white"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 4 : isGood ? 3 : 2.5}
                        className={
                          isSelected
                            ? "fill-zinc-950 dark:fill-white"
                            : isGood
                            ? "fill-zinc-950 dark:fill-white"
                            : "fill-zinc-400 dark:fill-white/50"
                        }
                      />
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>

        {/* Clean separated detail bar on click — click to dismiss */}
        {selectedPoint && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedDayNum(null);
            }}
            title="Click to dismiss"
            className="w-full rounded-xl bg-white/90 dark:bg-white/[0.08] px-3.5 py-2.5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-xs font-mono text-zinc-900 dark:text-white animate-in fade-in duration-150 cursor-pointer hover:bg-white dark:hover:bg-white/15 transition"
          >
            <span className="font-medium text-zinc-600 dark:text-zinc-300">
              {formatMetricDate(
                selectedPoint.unlockDate,
                selectedPoint.day,
                currentDayNumber
              )}
            </span>
            <span className="h-3.5 w-px bg-zinc-200 dark:bg-white/15 shrink-0" />
            <span className="text-zinc-900 dark:text-white">
              {selectedPoint.bedtime || "22:00"} – {selectedPoint.wakeTime || "06:30"}
            </span>
            <span className="h-3.5 w-px bg-zinc-200 dark:bg-white/15 shrink-0" />
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/10 font-semibold text-zinc-950 dark:text-white">
              {selectedPoint.mins > 0 ? formatSleepHours(selectedPoint.mins) : "0h"}
            </span>
          </button>
        )}
      </div>
    </FlippableMetricCard>
  );
}
