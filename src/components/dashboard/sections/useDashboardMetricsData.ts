"use client";

import { useCallback, useMemo, useState } from "react";
import type { DailyLogDTO } from "@/wellness/services/daily-log";
import {
  addWibDays,
  formatDateOnlyKey,
  formatWibDateKey,
  parseWibDateKey,
} from "@/wellness/utils/timezone";
import { computeTrainingDayRatio } from "@/wellness/utils/wellness-metrics";
import { evaluateDayTaskState, type MyPlanIndexItem, type PlanDay } from "../tabs/my-plan/myPlanUtils";
import type { EnrollmentItem, ProgramDayItem, ProgramItem } from "../types";
import { isCohortEnded, isCohortUpcoming } from "./dashboardUtils";

function serializeDailyMealNotes(gLog: DailyLogDTO | null): string | null {
  if (
    !gLog ||
    (gLog.mealQualityMode == null &&
      gLog.caloriesKcal <= 0 &&
      gLog.carbsG <= 0 &&
      gLog.proteinG <= 0 &&
      gLog.fatG <= 0)
  ) {
    return null;
  }
  return JSON.stringify({
    mealsCount: gLog.mealsCount || 1,
    mealFeeling: gLog.mealFeeling || undefined,
    calories: gLog.caloriesKcal,
    carbsG: gLog.carbsG,
    proteinG: gLog.proteinG,
    fatG: gLog.fatG,
    mealEntries: Array.isArray(gLog.mealEntriesJson) ? gLog.mealEntriesJson : [],
  });
}

function mapMealCompliance(gLog: DailyLogDTO | null): string | null {
  if (gLog?.mealQualityMode === "ON_PLAN") return "FULL";
  if (gLog?.mealQualityMode === "PARTIAL") return "PARTIAL";
  if (gLog?.mealQualityMode === "OFF_TRACK") return "OFF_TRACK";
  if (gLog?.mealQualityMode === "SELF_LOGGED") return "SELF_LOGGED";
  return null;
}

export function useDashboardMetricsData({
  todayWibDateKey,
  activeEnrollments,
  allActiveEnrollments,
  allJoinedEnrollments,
  myEnrolledPrograms,
  programById,
  selectedProgId,
  dailyLogsByDate,
  loggedDateKeys,
  overlayDay,
  ensureDateRangeLoaded,
}: {
  todayWibDateKey: string;
  activeEnrollments: EnrollmentItem[];
  allActiveEnrollments: EnrollmentItem[];
  allJoinedEnrollments: EnrollmentItem[];
  myEnrolledPrograms: ProgramItem[];
  programById: Map<string, ProgramItem>;
  selectedProgId: string;
  dailyLogsByDate: Record<string, DailyLogDTO>;
  loggedDateKeys: string[];
  overlayDay: (d: ProgramDayItem) => ProgramDayItem;
  ensureDateRangeLoaded: (startDate: string, endDate: string) => Promise<void>;
}) {
  const [selectedHomeDateKey, setSelectedHomeDateKey] = useState<string>(todayWibDateKey);

  const overlappingTrainingCount = useMemo(() => {
    let count = 0;
    for (const enr of activeEnrollments) {
      const prog = programById.get(enr.programId);
      if (!prog?.days) continue;
      const hasTrainingToday = prog.days.some(
        (d) =>
          d.dayType === "TRAINING_DAY" &&
          (d.wibDateKey === todayWibDateKey || (d.isCalendarUnlocked && !d.isPast2359))
      );
      if (hasTrainingToday) count++;
    }
    return count;
  }, [activeEnrollments, programById, todayWibDateKey]);

  const standaloneDays = useMemo<PlanDay[]>(() => {
    const base = parseWibDateKey(todayWibDateKey);
    if (!base) return [];
    const yesterdayKey = formatDateOnlyKey(addWibDays(base, -1));

    const trainingByDate = new Map<string, { scheduled: number; completed: number }>();
    for (const prog of myEnrolledPrograms) {
      for (const rawDay of prog.days || []) {
        const d = overlayDay(rawDay);
        if (d.dayType !== "TRAINING_DAY") continue;
        const dk = d.wibDateKey || (d.unlockDate ? formatWibDateKey(d.unlockDate) : null);
        if (!dk) continue;
        const entry = trainingByDate.get(dk) ?? { scheduled: 0, completed: 0 };
        entry.scheduled += 1;
        if (computeTrainingDayRatio(d) >= 1) entry.completed += 1;
        trainingByDate.set(dk, entry);
      }
    }

    const list: PlanDay[] = [];
    for (let offset = -29; offset <= 0; offset++) {
      const dt = addWibDays(base, offset);
      const dateKey = formatDateOnlyKey(dt);
      const gLog = dailyLogsByDate[dateKey] ?? null;
      const isEditable = dateKey === todayWibDateKey || dateKey === yesterdayKey;
      const tr = trainingByDate.get(dateKey) ?? { scheduled: 0, completed: 0 };

      list.push({
        id: `standalone-${dateKey}`,
        dayNumber: offset + 30,
        title: "Daily Wellness",
        dayType: tr.scheduled > 0 ? "TRAINING_DAY" : "REST_DAY",
        wibDateKey: dateKey,
        unlockDate: dt.toISOString(),
        isCalendarUnlocked: true,
        isPast2359: !isEditable,
        videoUrl: null,
        videoChecklist: [],
        mealRecommendation: null,
        meetupLink: null,
        onsiteVenue: null,
        onsiteSchedule: null,
        restInstructions: null,
        customTasks: [],
        globalTrainingScheduled: tr.scheduled,
        globalTrainingCompleted: tr.completed,
        userProgress: gLog
          ? {
              videoWatched: false,
              isCompleted: false,
              checklistCompleted: null,
              bedtime: gLog.bedtime,
              wakeTime: gLog.wakeTime,
              sleepDurationMinutes: gLog.sleepDurationMinutes,
              assessmentResponse: gLog.sleepFeeling
                ? `Sleep Feeling: ${gLog.sleepFeeling}`
                : null,
              mealCompliance: mapMealCompliance(gLog),
              mealNotes: serializeDailyMealNotes(gLog),
              waterMl: gLog.waterMl,
              urineColor: gLog.urineColor ?? null,
              stepsCount: gLog.stepsCount,
              stepsBurnedKcal: gLog.stepsBurnedKcal,
              caloriesKcal: gLog.caloriesKcal,
              carbsG: gLog.carbsG,
              proteinG: gLog.proteinG,
              fatG: gLog.fatG,
              mealQualityMode: gLog.mealQualityMode,
              extraWorkouts: gLog.extraWorkouts ?? [],
            }
          : null,
      });
    }
    return list;
  }, [todayWibDateKey, dailyLogsByDate, myEnrolledPrograms, overlayDay]);

  const standaloneTodayDay = standaloneDays[standaloneDays.length - 1] ?? null;

  const standaloneDaysWithSelected = useMemo<PlanDay[]>(() => {
    if (
      !selectedHomeDateKey ||
      standaloneDays.some((d) => d.wibDateKey === selectedHomeDateKey)
    ) {
      return standaloneDays;
    }
    const selDt = parseWibDateKey(selectedHomeDateKey);
    const todayDt = parseWibDateKey(todayWibDateKey);
    if (!selDt || !todayDt) return standaloneDays;

    const yesterdayKey = formatDateOnlyKey(addWibDays(todayDt, -1));
    const isEditable =
      selectedHomeDateKey === todayWibDateKey || selectedHomeDateKey === yesterdayKey;
    const gLog = dailyLogsByDate[selectedHomeDateKey] ?? null;
    const diffDaysFromToday = Math.round((selDt.getTime() - todayDt.getTime()) / 86400000);

    const extraDay: PlanDay = {
      id: `standalone-${selectedHomeDateKey}`,
      dayNumber: diffDaysFromToday + 30,
      title: "Daily Wellness",
      dayType: "REST_DAY",
      wibDateKey: selectedHomeDateKey,
      unlockDate: selDt.toISOString(),
      isCalendarUnlocked: true,
      isPast2359: !isEditable,
      videoUrl: null,
      videoChecklist: [],
      mealRecommendation: null,
      meetupLink: null,
      onsiteVenue: null,
      onsiteSchedule: null,
      restInstructions: null,
      customTasks: [],
      userProgress: gLog
        ? {
            videoWatched: false,
            isCompleted: false,
            checklistCompleted: null,
            bedtime: gLog.bedtime,
            wakeTime: gLog.wakeTime,
            sleepDurationMinutes: gLog.sleepDurationMinutes,
            assessmentResponse: gLog.sleepFeeling
              ? `Sleep Feeling: ${gLog.sleepFeeling}`
              : null,
            mealCompliance: mapMealCompliance(gLog),
            mealNotes: serializeDailyMealNotes(gLog),
            waterMl: gLog.waterMl,
            urineColor: gLog.urineColor ?? null,
            stepsCount: gLog.stepsCount,
            stepsBurnedKcal: gLog.stepsBurnedKcal,
            caloriesKcal: gLog.caloriesKcal,
            carbsG: gLog.carbsG,
            proteinG: gLog.proteinG,
            fatG: gLog.fatG,
            mealQualityMode: gLog.mealQualityMode,
            extraWorkouts: gLog.extraWorkouts ?? [],
          }
        : null,
    };

    return [extraDay, ...standaloneDays].sort((a, b) => a.dayNumber - b.dayNumber);
  }, [selectedHomeDateKey, standaloneDays, todayWibDateKey, dailyLogsByDate]);

  const handleSelectHomeDate = useCallback(
    (dateKey: string) => {
      setSelectedHomeDateKey(dateKey);
      const selDt = parseWibDateKey(dateKey);
      const todayDt = parseWibDateKey(todayWibDateKey);
      if (!selDt || !todayDt) return;
      const startDt = addWibDays(selDt, -2);
      const endDt = addWibDays(selDt, 2);
      const cappedEnd = endDt.getTime() > todayDt.getTime() ? todayDt : endDt;
      if (startDt.getTime() <= cappedEnd.getTime()) {
        void ensureDateRangeLoaded(formatDateOnlyKey(startDt), formatDateOnlyKey(cappedEnd));
      }
    },
    [todayWibDateKey, ensureDateRangeLoaded]
  );

  const handleOpenHomeMetricsSubtab = useCallback(() => {
    const todayDt = parseWibDateKey(todayWibDateKey);
    if (!todayDt) return;
    const startDt = addWibDays(todayDt, -29);
    const endDt = addWibDays(todayDt, -14);
    if (startDt.getTime() <= endDt.getTime()) {
      void ensureDateRangeLoaded(formatDateOnlyKey(startDt), formatDateOnlyKey(endDt));
    }
  }, [todayWibDateKey, ensureDateRangeLoaded]);

  const extractStandaloneDateKey = useCallback(
    (dayId?: string) =>
      dayId?.startsWith("standalone-") ? dayId.slice("standalone-".length) : todayWibDateKey,
    [todayWibDateKey]
  );

  const streakStats = useMemo(() => {
    const dateSet = new Set<string>(loggedDateKeys);
    for (const [dk, dl] of Object.entries(dailyLogsByDate)) {
      const hasEntry =
        (dl.sleepDurationMinutes ?? 0) > 0 ||
        Boolean(dl.bedtime && dl.wakeTime) ||
        (dl.waterMl ?? 0) > 0 ||
        (dl.stepsCount ?? 0) > 0 ||
        (dl.caloriesKcal ?? 0) > 0 ||
        (dl.mealsCount ?? 0) > 0 ||
        Boolean(dl.mealQualityMode) ||
        (dl.extraWorkouts?.length ?? 0) > 0;
      if (hasEntry) dateSet.add(dk);
      else dateSet.delete(dk);
    }

    const toDayIdx = (key: string): number | null => {
      const [y, m, d] = key.split("-").map(Number);
      if (!y || !m || !d) return null;
      return Math.floor(Date.UTC(y, m - 1, d, 12, 0, 0) / 86400000);
    };

    const todayIdx = toDayIdx(todayWibDateKey);
    if (todayIdx === null) return { streakDays: 0, graceDaysRemaining: 7 };

    const validDaysDesc = Array.from(dateSet)
      .map((k) => toDayIdx(k))
      .filter((idx): idx is number => idx !== null && idx <= todayIdx)
      .sort((a, b) => b - a);

    if (validDaysDesc.length === 0) return { streakDays: 0, graceDaysRemaining: 7 };

    const missedSinceLatest = todayIdx - validDaysDesc[0];
    if (missedSinceLatest > 7) return { streakDays: 0, graceDaysRemaining: 7 };

    let count = 1;
    for (let i = 1; i < validDaysDesc.length; i++) {
      const emptyDaysBetween = validDaysDesc[i - 1] - validDaysDesc[i] - 1;
      if (emptyDaysBetween <= 7) count += 1;
      else break;
    }

    return {
      streakDays: count,
      graceDaysRemaining: Math.max(0, 7 - missedSinceLatest),
    };
  }, [loggedDateKeys, dailyLogsByDate, todayWibDateKey]);

  const planOptions = allJoinedEnrollments.map((e) => ({
    programId: e.programId,
    title: e.title,
  }));

  const myPlanIndexItems: MyPlanIndexItem[] = allJoinedEnrollments.map((e) => {
    const fullProg = programById.get(e.programId);
    const days = fullProg?.days || [];
    const totalDays = days.length || e.dayCount || 0;
    const completedDays = days.filter((d) => !!overlayDay(d).userProgress?.isCompleted).length;
    const liveIdx = days.findIndex((d) => d.isCalendarUnlocked && !d.isPast2359);
    const liveDay = liveIdx >= 0 ? days[liveIdx] : null;
    const currentDayNumber = liveDay
      ? liveDay.dayNumber
      : Math.min(totalDays || 1, Math.max(1, completedDays + 1));
    const locType = e.locationType || fullProg?.locationType;
    const isCompleted =
      e.status === "COMPLETED" ||
      e.status === "EXPIRED" ||
      isCohortEnded(e.startDate, e.endDate, e.dayCount, locType, days);
    const isUpcoming = !isCompleted && isCohortUpcoming(e.startDate || fullProg?.startDate, locType);
    const resolvedLiveDay = liveDay ? overlayDay(liveDay) : null;
    const liveEval =
      !isCompleted && !isUpcoming && resolvedLiveDay
        ? evaluateDayTaskState(resolvedLiveDay)
        : null;
    const todayTotalTasksCount =
      liveEval && resolvedLiveDay ? 1 + (resolvedLiveDay.customTasks?.length ?? 0) : 0;
    const todayCompletedTasksCount =
      liveEval && resolvedLiveDay
        ? (liveEval.initialDone[1] ? 1 : 0) +
          (resolvedLiveDay.customTasks ?? []).filter((ct) => Boolean(ct.submission)).length
        : 0;

    return {
      programId: e.programId,
      title: e.title,
      batchNumber: e.batchNumber ?? fullProg?.batchNumber ?? null,
      coachName: e.coachName || fullProg?.coachName || "",
      organizationName: e.organizationName || fullProg?.organizationName || null,
      organizationLogo: e.organizationLogo || fullProg?.organizationLogo || null,
      coverImage: fullProg?.coverImage || e.coverImage || null,
      dayCount: e.dayCount,
      startDate: e.startDate,
      endDate: e.endDate,
      locationType: locType,
      category: fullProg?.category || null,
      city: e.city || fullProg?.city || null,
      isUpcoming,
      isCompleted,
      completedDays,
      totalDays,
      currentDayNumber,
      dailyCommitment: fullProg?.dailyCommitment || "15–20 Mins / Day",
      todayDayType: !isCompleted && !isUpcoming && liveDay ? liveDay.dayType : null,
      todayCoreTaskDone: Boolean(liveEval?.initialDone[1]),
      tomorrowDayType:
        !isCompleted && !isUpcoming && liveIdx >= 0 ? (days[liveIdx + 1]?.dayType ?? null) : null,
      pendingTasksCount: Math.max(0, todayTotalTasksCount - todayCompletedTasksCount),
      todayTotalTasksCount,
      todayCompletedTasksCount,
    };
  });

  const overviewEnrollment =
    allJoinedEnrollments.find((e) => e.programId === selectedProgId) ||
    activeEnrollments[0] ||
    allActiveEnrollments[0] ||
    allJoinedEnrollments[0] ||
    null;

  return {
    selectedHomeDateKey,
    overlappingTrainingCount,
    standaloneDays,
    standaloneTodayDay,
    standaloneDaysWithSelected,
    handleSelectHomeDate,
    handleOpenHomeMetricsSubtab,
    extractStandaloneDateKey,
    streakStats,
    planOptions,
    myPlanIndexItems,
    overviewEnrollment,
  };
}
