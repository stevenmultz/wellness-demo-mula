"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  computePersonalizedCalorieTarget,
  computeTrainingDayRatio,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { BodyMetricPoint } from "../BodyProgressWidget";
import { calcSleepMins, type PlanDay } from "./myPlanUtils";
import { WeightWidget } from "./metrics/WeightWidget";
import { StepsWidget } from "./metrics/StepsWidget";
import { CaloriesWidget } from "./metrics/CaloriesWidget";
import { HydrationWidget } from "./metrics/HydrationWidget";
import { TrainingWidget } from "./metrics/TrainingWidget";
import { SleepWidget } from "./metrics/SleepWidget";
import { buildMetricDetailData } from "./metrics/metricDetailBuilder";
import type { MetricDetailKey } from "./metrics/MetricDetailModal";

const MetricDetailModal = dynamic(
  () => import("./metrics/MetricDetailModal").then((m) => m.MetricDetailModal),
  { ssr: false }
);

export { computeTrainingDayRatio };

export function WellnessPerformanceCard({
  days,
  globalMonthlyDays,
  currentDayNumber,
  selectedDateKey,
  selectedFocusDay,
  bodyMetricLogs = [],
  programId,
  userGender,
  userAge,
  trainingOnly = false,
}: {
  days: PlanDay[];
  globalMonthlyDays?: PlanDay[];
  currentDayNumber: number;
  selectedDateKey?: string;
  selectedFocusDay?: PlanDay | null;
  bodyMetricLogs?: BodyMetricPoint[];
  programId?: string;
  userGender?: string | null;
  userAge?: number | null;
  trainingOnly?: boolean;
}) {
  const [mountNowMs] = useState(() => Date.now());
  const { locale } = useLocale();
  const isId = locale === "id";
  const [selectedMetricDetail, setSelectedMetricDetail] = useState<MetricDetailKey | null>(null);

  useEffect(() => {
    if (!selectedMetricDetail || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedMetricDetail(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedMetricDetail]);

  const useGlobalMonth = Boolean(globalMonthlyDays && globalMonthlyDays.length > 0);
  const sourceDays = useGlobalMonth ? globalMonthlyDays! : days;
  const sorted = useMemo(
    () => [...sourceDays].sort((a, b) => a.dayNumber - b.dayNumber),
    [sourceDays]
  );
  const todayDayNum = useGlobalMonth
    ? sorted[sorted.length - 1]?.dayNumber || 30
    : currentDayNumber && currentDayNumber > 0
      ? currentDayNumber
      : 1;

  // Daily widgets (/ day) follow the date selected on the Home 5-date strip,
  // while monthly widgets (/ mo) stay anchored to the rolling 30-day window up to todayDayNum.
  const resolvedFocusDay =
    useGlobalMonth && selectedDateKey
      ? sorted.find((d) => d.wibDateKey === selectedDateKey) ??
        selectedFocusDay ??
        sorted[sorted.length - 1]
      : sorted.find((d) => d.dayNumber === todayDayNum);
  const focusDayNum = resolvedFocusDay?.dayNumber ?? todayDayNum;
  const dailyWidgetDays = useMemo(
    () =>
      resolvedFocusDay && !sorted.some((d) => d.dayNumber === resolvedFocusDay.dayNumber)
        ? [resolvedFocusDay, ...sorted].sort((a, b) => a.dayNumber - b.dayNumber)
        : sorted,
    [resolvedFocusDay, sorted]
  );

  const sortedBodyLogsDesc = useMemo(
    () =>
      [...bodyMetricLogs].sort(
        (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
      ),
    [bodyMetricLogs]
  );
  const latestWeightLog = sortedBodyLogsDesc.find(
    (l) => typeof l.weightKg === "number" && l.weightKg > 20 && l.weightKg < 300
  );
  const latestHeightLog = sortedBodyLogsDesc.find(
    (l) => typeof l.heightCm === "number" && l.heightCm > 100 && l.heightCm < 240
  );
  const calorieTarget = computePersonalizedCalorieTarget({
    gender: userGender,
    age: userAge,
    weightKg: latestWeightLog?.weightKg ?? null,
    heightCm: latestHeightLog?.heightCm ?? null,
  });

  const validSleeps = useMemo(
    () =>
      sorted
        .filter((d) => d.dayNumber <= todayDayNum)
        .map((d) => ({
          dayNumber: d.dayNumber,
          mins: calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime),
        }))
        .filter((s) => s.mins > 0),
    [sorted, todayDayNum]
  );

  let sleepDeltaMins = 0;
  if (validSleeps.length >= 2) {
    const currentAvg = validSleeps.reduce((acc, s) => acc + s.mins, 0) / validSleeps.length;
    const prevSlice = validSleeps.slice(0, -1);
    const prevAvg = prevSlice.reduce((acc, s) => acc + s.mins, 0) / prevSlice.length;
    sleepDeltaMins = Math.round(currentAvg - prevAvg);
  }

  const allTrainingUpToToday = sorted.filter(
    (d) => d.dayType === "TRAINING_DAY" && d.dayNumber <= todayDayNum
  );
  const closedTrainingDays = allTrainingUpToToday.filter(
    (d) => d.dayNumber < todayDayNum || d.isPast2359
  );
  const todayTrainingDay = allTrainingUpToToday.find(
    (d) => d.dayNumber === todayDayNum && !d.isPast2359
  );
  const trainingEvalDays =
    todayTrainingDay &&
    (computeTrainingDayRatio(todayTrainingDay) > 0 || closedTrainingDays.length === 0)
      ? [...closedTrainingDays, todayTrainingDay]
      : closedTrainingDays;
  const hasTrainingData =
    trainingEvalDays.length > 0 &&
    (closedTrainingDays.length > 0 || computeTrainingDayRatio(todayTrainingDay!) > 0);

  const computeSliceTrainingPct = (slice: PlanDay[]): number => {
    if (slice.length === 0) return 0;
    const isGlobalSlice = slice.some((d) => typeof d.globalTrainingScheduled === "number");
    if (isGlobalSlice) {
      let totalScheduled = 0;
      let totalCompleted = 0;
      for (const d of slice) {
        const sched = Math.max(0, d.globalTrainingScheduled ?? 0);
        const comp = Math.max(0, Math.min(sched, d.globalTrainingCompleted ?? 0));
        totalScheduled += sched;
        totalCompleted += comp;
      }
      return totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;
    }
    return Math.round(
      (slice.reduce((acc, d) => acc + computeTrainingDayRatio(d), 0) / slice.length) * 100
    );
  };

  const trainingPct = computeSliceTrainingPct(trainingEvalDays);
  let trainingDelta = 0;
  if (trainingEvalDays.length >= 2) {
    const prevPct = computeSliceTrainingPct(trainingEvalDays.slice(0, -1));
    trainingDelta = trainingPct - prevPct;
  }

  const detailViewData = useMemo(
    () =>
      buildMetricDetailData({
        selectedMetricDetail,
        isId,
        sorted,
        dailyWidgetDays,
        todayDayNum,
        focusDayNum,
        bodyMetricLogs,
        mountNowMs,
        calorieTarget,
        trainingPct,
        hasTrainingData,
        validSleeps,
      }),
    [
      selectedMetricDetail,
      isId,
      sorted,
      dailyWidgetDays,
      todayDayNum,
      focusDayNum,
      bodyMetricLogs,
      mountNowMs,
      calorieTarget,
      trainingPct,
      hasTrainingData,
      validSleeps,
    ]
  );

  return (
    <section className="w-full space-y-3 sm:space-y-4">
      {!trainingOnly && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <WeightWidget
              days={sorted}
              bodyMetricLogs={bodyMetricLogs}
              programId={programId}
              currentDayNumber={todayDayNum}
              onClick={() => setSelectedMetricDetail("weight")}
            />
            <StepsWidget
              days={dailyWidgetDays}
              currentDayNumber={focusDayNum}
              onClick={() => setSelectedMetricDetail("steps")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <CaloriesWidget
              days={dailyWidgetDays}
              currentDayNumber={focusDayNum}
              calorieTarget={calorieTarget}
              onClick={() => setSelectedMetricDetail("calories")}
            />
            <HydrationWidget
              days={dailyWidgetDays}
              currentDayNumber={focusDayNum}
              onClick={() => setSelectedMetricDetail("water")}
            />
          </div>
        </>
      )}

      <TrainingWidget
        days={sorted}
        pct={trainingPct}
        currentDayNumber={todayDayNum}
        deltaPct={trainingDelta}
        hasData={hasTrainingData}
        onClick={trainingOnly ? undefined : () => setSelectedMetricDetail("training")}
      />

      {!trainingOnly && (
        <SleepWidget
          days={sorted}
          deltaMins={sleepDeltaMins}
          currentDayNumber={todayDayNum}
          onClick={() => setSelectedMetricDetail("sleep")}
        />
      )}

      {detailViewData && (
        <MetricDetailModal
          detailViewData={detailViewData}
          isId={isId}
          onClose={() => setSelectedMetricDetail(null)}
        />
      )}
    </section>
  );
}
