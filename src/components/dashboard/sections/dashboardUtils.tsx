"use client";

import { Component, type ReactNode } from "react";
import { getWibCalendarDate, WIB_OFFSET_MS } from "@/wellness/utils/timezone";
import type { DailyLogDTO } from "@/wellness/services/daily-log";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import type { BodyMetricPoint } from "../tabs/BodyProgressWidget";
import type { EnrollmentItem, ProgramItem, UserProfile } from "../types";

export interface DashboardProps {
  user: UserProfile;
  myPrograms: EnrollmentItem[];
  allPrograms: ProgramItem[];
  dailyPlans: ProgramDailyPlan[];
  initialBodyMetricLogs?: BodyMetricPoint[];
  initialDailyLogs?: DailyLogDTO[];
  initialLoggedDateKeys?: string[];
  trackingAccess?: TrackingAccessStatusDTO;
  trackingPassPlans?: TrackingPassPlanDTO[];
  initialAsyncLoad?: boolean;
  initialHomeLoaded?: boolean;
}

export function DashboardTabChunkSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading section"
      className="flex-1 w-full space-y-4 pt-2 pb-16"
    >
      <div className="h-8 w-44 rounded-xl skeleton-block" />
      <div className="h-36 w-full rounded-2xl skeleton-block" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="h-40 rounded-2xl skeleton-block" />
        <div className="h-40 rounded-2xl skeleton-block" />
      </div>
    </div>
  );
}

export function isCohortEnded(
  startDate?: string | Date | null,
  endDate?: string | Date | null,
  dayCount?: number | null,
  locationType?: string | null,
  days?: ProgramItem["days"]
): boolean {
  if (days && days.length > 0 && days.every((d) => !!d.userProgress?.isCompleted)) {
    return true;
  }
  const now = new Date();
  if (locationType !== "ONLINE" && endDate) {
    const end = new Date(endDate);
    const wibEnd = getWibCalendarDate(end);
    const cutoff = new Date(
      Date.UTC(wibEnd.year, wibEnd.month, wibEnd.date, 23, 59, 59, 999) - WIB_OFFSET_MS
    );
    return now > cutoff;
  }
  if (startDate && dayCount && dayCount > 0) {
    const start = new Date(startDate);
    const wibStart = getWibCalendarDate(start);
    const endCutoff = new Date(
      Date.UTC(wibStart.year, wibStart.month, wibStart.date + (dayCount - 1), 23, 59, 59, 999) -
        WIB_OFFSET_MS
    );
    return now > endCutoff;
  }
  return false;
}

export function findCurrentProgramDayIndex(days: ProgramItem["days"] | undefined): number {
  if (!days || days.length === 0) return -1;
  const activeTodayIdx = days.findIndex((d) => d.isCalendarUnlocked && !d.isPast2359);
  if (activeTodayIdx >= 0) return activeTodayIdx;
  const nextIncompleteIdx = days.findIndex((d) => !d.userProgress?.isCompleted);
  if (nextIncompleteIdx >= 0) return nextIncompleteIdx;
  return days.length - 1;
}

export function isCohortUpcoming(startDate?: string | Date | null, locationType?: string | null) {
  if (locationType === "ONLINE" || !startDate) return false;
  const now = new Date();
  const wibNow = getWibCalendarDate(now);
  const wibStart = getWibCalendarDate(new Date(startDate));
  const nowDayStart = Date.UTC(wibNow.year, wibNow.month, wibNow.date);
  const startDayStart = Date.UTC(wibStart.year, wibStart.month, wibStart.date);
  return nowDayStart < startDayStart;
}

export class TabSafeBoundary extends Component<
  { tabName: string; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { tabName: string; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    console.error(`[DashboardTab:${this.props.tabName}]`, err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-medium text-zinc-900">
            Unable to render this section right now.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="h-9 px-4 rounded-full bg-zinc-950 text-white text-xs font-semibold active:scale-95 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
