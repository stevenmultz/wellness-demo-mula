"use client";

import { useState } from "react";
import { rateWeeklyWeightChangeKg } from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { BodyMetricPoint } from "../../BodyProgressWidget";
import { FillScaleIcon } from "../../sharedFillIcons";
import type { PlanDay } from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay, formatMetricDate } from "./metricShared";

// ─── 1. Body Weight Widget (Global Timestamp-Sorted, Neutral Monochrome Delta) ─
interface TimestampedWeightPoint {
  recordedMs: number;
  weightKg: number;
}

export function WeightWidget({
  days,
  bodyMetricLogs = [],
  onClick,
}: {
  days: PlanDay[];
  bodyMetricLogs?: BodyMetricPoint[];
  programId?: string;
  currentDayNumber?: number;
  onClick?: () => void;
}) {
  const [mountNowMs] = useState(() => Date.now());
  const byDayBucket = new Map<string, TimestampedWeightPoint>();

  // Include ALL global body weight logs across programs & self-logs sorted by real timestamp
  for (const log of bodyMetricLogs) {
    if (typeof log.weightKg === "number" && log.weightKg > 20 && log.weightKg < 300) {
      const ts = new Date(log.recordedAt).getTime();
      if (!Number.isFinite(ts)) continue;
      const dayKey = new Date(ts + 7 * 3600 * 1000).toISOString().slice(0, 10);
      const prev = byDayBucket.get(dayKey);
      if (!prev || ts >= prev.recordedMs) {
        byDayBucket.set(dayKey, {
          recordedMs: ts,
          weightKg: Number(log.weightKg.toFixed(1)),
        });
      }
    }
  }

  for (const d of days) {
    for (const ct of d.customTasks || []) {
      const vals = ct.submission?.values;
      if (vals && typeof vals === "object") {
        const rawW =
          (vals as Record<string, unknown>).weightKg ??
          (vals as Record<string, unknown>).weight;
        const numW = Number(rawW);
        if (Number.isFinite(numW) && numW > 20 && numW < 300) {
          const ts = ct.submission?.submittedAt
            ? new Date(ct.submission.submittedAt).getTime()
            : d.unlockDate
              ? new Date(d.unlockDate).getTime()
              : mountNowMs;
          if (!Number.isFinite(ts)) continue;
          const dayKey = new Date(ts + 7 * 3600 * 1000).toISOString().slice(0, 10);
          const prev = byDayBucket.get(dayKey);
          if (!prev || ts >= prev.recordedMs) {
            byDayBucket.set(dayKey, {
              recordedMs: ts,
              weightKg: Number(numW.toFixed(1)),
            });
          }
        }
      }
    }
  }

  const sortedPoints = Array.from(byDayBucket.values()).sort(
    (a, b) => a.recordedMs - b.recordedMs
  );

  const latestPoint =
    sortedPoints.length > 0 ? sortedPoints[sortedPoints.length - 1] : null;
  const latestWeight = latestPoint ? latestPoint.weightKg : 0;

  // Find closest reference log ~30 days prior (monthly weight change)
  const DAY_MS = 24 * 60 * 60 * 1000;
  let monthlyDeltaKg: number | null = null;
  let weeklyEquivDeltaKg: number | null = null;
  if (latestPoint && sortedPoints.length >= 2) {
    const targetMs = latestPoint.recordedMs - 30 * DAY_MS;
    const priorPoints = sortedPoints.slice(0, -1);
    let referencePoint = priorPoints[0];
    let bestDist = Math.abs(referencePoint.recordedMs - targetMs);
    for (const pt of priorPoints) {
      const dist = Math.abs(pt.recordedMs - targetMs);
      if (dist < bestDist) {
        bestDist = dist;
        referencePoint = pt;
      }
    }
    monthlyDeltaKg = Number((latestWeight - referencePoint.weightKg).toFixed(1));
    const elapsedWeeks = Math.max(
      1,
      (latestPoint.recordedMs - referencePoint.recordedMs) / (7 * DAY_MS)
    );
    weeklyEquivDeltaKg = Number((monthlyDeltaKg / elapsedWeeks).toFixed(2));
  }

  const weightStatus = rateWeeklyWeightChangeKg(weeklyEquivDeltaKg, sortedPoints.length);

  return (
    <FlippableMetricCard
      title="Weight"
      periodLabel="/ mo"
      icon={<FillScaleIcon />}
      status={weightStatus}
      frontClassName="space-y-0"
      onClick={onClick}
      valueSlot={
        <MetricValueDisplay
          value={latestWeight > 0 ? latestWeight.toFixed(1) : "—"}
          unit={latestWeight > 0 ? "kg" : undefined}
          delta={monthlyDeltaKg ?? undefined}
          deltaUnit=" kg"
          showDelta={monthlyDeltaKg !== null}
          neutralDelta
        />
      }
    />
  );
}
