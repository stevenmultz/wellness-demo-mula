"use client";

import { rateStepsCount } from "@/wellness/utils/wellness-metrics";
import { FillFootprintsIcon } from "../../sharedFillIcons";
import type { PlanDay } from "../myPlanUtils";
import { FlippableMetricCard, MetricValueDisplay } from "./metricShared";

export function StepsWidget({
  days,
  currentDayNumber,
  onClick,
}: {
  days: PlanDay[];
  currentDayNumber?: number;
  onClick?: () => void;
}) {
  const todayDayNum =
    typeof currentDayNumber === "number" && Number.isFinite(currentDayNumber)
      ? currentDayNumber
      : 1;
  const elapsedDays = days.filter((d) => d.dayNumber <= todayDayNum);
  const todayDay = elapsedDays.find((d) => d.dayNumber === todayDayNum);
  const todaySteps = todayDay?.userProgress?.stepsCount ?? 0;

  const priorLogged = elapsedDays
    .filter((d) => d.dayNumber < todayDayNum)
    .map((d) => d.userProgress?.stepsCount ?? 0)
    .filter((s) => s > 0);

  let stepsDelta: number | undefined;
  if (todaySteps > 0 && priorLogged.length >= 1) {
    const prevSum = priorLogged.reduce((acc, s) => acc + s, 0);
    const prevAvg = prevSum / priorLogged.length;
    const currentAvg = (prevSum + todaySteps) / (priorLogged.length + 1);
    stepsDelta = Math.round(currentAvg - prevAvg);
  }

  const stepsStatus = rateStepsCount(todaySteps, true);

  return (
    <FlippableMetricCard
      title="Steps"
      periodLabel="/ day"
      icon={<FillFootprintsIcon />}
      status={stepsStatus}
      frontClassName="space-y-0"
      onClick={onClick}
      valueSlot={
        <MetricValueDisplay
          value={todaySteps.toLocaleString()}
          delta={stepsDelta}
          deltaUnit=""
          showDelta={stepsDelta !== undefined}
        />
      }
    />
  );
}
