"use client";

import { useMemo, useState } from "react";
import type { DailyLogDTO } from "@/wellness/services/daily-log";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { EnrollmentItem, ProgramItem } from "../types";
import { findCurrentProgramDayIndex, isCohortEnded } from "./dashboardUtils";

export function useDashboardEnrollmentState({
  myPrograms,
  allPrograms,
  dailyLogs,
  trackingAccessState,
  trackingAccessUntil,
  programById,
}: {
  myPrograms: EnrollmentItem[];
  allPrograms: ProgramItem[];
  dailyLogs: DailyLogDTO[];
  trackingAccessState?: TrackingAccessStatusDTO;
  trackingAccessUntil?: string | null;
  programById: Map<string, ProgramItem>;
}) {
  const myEnrolledPrograms = useMemo(() => {
    const ids = new Set(myPrograms.map((e) => e.programId));
    return allPrograms.filter((p) => ids.has(p.id));
  }, [myPrograms, allPrograms]);

  const allActiveEnrollments = useMemo(
    () => myPrograms.filter((e) => e.status === "ACTIVE"),
    [myPrograms]
  );

  const allJoinedEnrollments = useMemo(() => {
    const seen = new Map<string, EnrollmentItem>();
    for (const e of myPrograms) {
      if (e.status !== "ACTIVE" && e.status !== "COMPLETED" && e.status !== "EXPIRED") continue;
      const existing = seen.get(e.programId);
      if (!existing || (existing.status !== "ACTIVE" && e.status === "ACTIVE")) {
        seen.set(e.programId, e);
      }
    }
    return Array.from(seen.values());
  }, [myPrograms]);

  const ongoingOrUpcomingEnrollment = useMemo(
    () =>
      allActiveEnrollments.find((e) => {
        const fullProg = programById.get(e.programId);
        return !isCohortEnded(
          e.startDate,
          e.endDate,
          e.dayCount,
          e.locationType || fullProg?.locationType,
          fullProg?.days
        );
      }),
    [allActiveEnrollments, programById]
  );

  const defaultProgramId =
    ongoingOrUpcomingEnrollment?.programId || allActiveEnrollments[0]?.programId || "";
  const [selectedProgIdState, setSelectedProgIdState] = useState<string>(defaultProgramId);
  const selectedProgId = selectedProgIdState || defaultProgramId;

  const hasInitialActivePlan = myPrograms.some((e) => {
    const fullProg = programById.get(e.programId);
    return (
      e.status === "ACTIVE" &&
      !isCohortEnded(
        e.startDate,
        e.endDate,
        e.dayCount,
        e.locationType || fullProg?.locationType,
        fullProg?.days
      )
    );
  });

  const resolvedTrackingAccess: TrackingAccessStatusDTO = trackingAccessState ?? {
    mode: hasInitialActivePlan
      ? "COHORT_ACTIVE"
      : myPrograms.length > 0
        ? "EXPIRED_ARCHIVE"
        : "NEW_USER",
    canWriteDailyLogs: hasInitialActivePlan,
    trackingAccessUntil: trackingAccessUntil ?? null,
    daysRemaining: 0,
    hasActiveCohort: hasInitialActivePlan,
    hasAnyHistory: myPrograms.length > 0 || dailyLogs.length > 0,
  };

  const currentProgram = useMemo(
    () =>
      myEnrolledPrograms.find((p) => p.id === selectedProgId) ||
      myEnrolledPrograms[0] ||
      null,
    [myEnrolledPrograms, selectedProgId]
  );

  const todayIndex = findCurrentProgramDayIndex(currentProgram?.days);
  const currentDay = todayIndex >= 0 ? currentProgram?.days?.[todayIndex] || null : null;

  const activeEnrollments = useMemo(
    () =>
      allActiveEnrollments.filter((e) => {
        const fullProg = programById.get(e.programId);
        return !isCohortEnded(
          e.startDate,
          e.endDate,
          e.dayCount,
          e.locationType || fullProg?.locationType,
          fullProg?.days
        );
      }),
    [allActiveEnrollments, programById]
  );

  const completedDaysCount =
    currentProgram?.days?.filter(
      (d) => !!d.userProgress?.isCompleted || (d.isPast2359 && !d.isSkipped)
    ).length || 0;

  const skippedDaysCount =
    currentProgram?.days?.filter((d) => d.isSkipped && !d.userProgress?.isCompleted).length || 0;

  return {
    myEnrolledPrograms,
    allActiveEnrollments,
    allJoinedEnrollments,
    selectedProgId,
    setSelectedProgIdState,
    hasInitialActivePlan,
    resolvedTrackingAccess,
    currentProgram,
    todayIndex,
    currentDay,
    activeEnrollments,
    completedDaysCount,
    skippedDaysCount,
  };
}
