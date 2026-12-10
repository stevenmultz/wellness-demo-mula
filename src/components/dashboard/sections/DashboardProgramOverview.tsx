"use client";

import type { ComponentProps, Dispatch, SetStateAction } from "react";
import { extractBodyMetricsFromValues, type ProgramDayCustomTaskDTO } from "@/wellness/utils/custom-tasks";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import type { BodyMetricPoint } from "../tabs/BodyProgressWidget";
import { MyPlanOverview, type PlanDay } from "../tabs/MyPlanTab";
import type { EnrollmentItem, ProgramDayItem, ProgramItem, UserProfile } from "../types";
import { isCohortEnded, isCohortUpcoming } from "./dashboardUtils";

export function DashboardProgramOverview({
  user,
  currentProgram,
  overviewEnrollment,
  overviewPlan,
  liveDay,
  currentDay,
  historyDays,
  standaloneDays,
  autoOpenTaskNonce,
  completedDaysCount,
  skippedDaysCount,
  dayChecklists,
  overlappingTrainingCount,
  bodyMetricLogs,
  setBodyMetricLogs,
  streakStats,
  planOptions,
  programById,
  overlayDay,
  setDayCompletedOverride,
  setCustomSubmissionsByTaskId,
  onBackToHome,
  onOpenDetails,
  onViewAllPrograms,
  onSelectPlan,
  onExplore,
  onViewHistory,
  onOpenGrowthAnalytics,
  onToggleCheck,
  onSyncChecklist,
  onSelectWorkout,
  onOpenVideo,
  onSaveWorkoutNotes,
  onSaveSleep,
  onSaveMeal,
  onSaveWater,
  onSaveSteps,
  onLogSelfBodyWeight,
  onAddExtraWorkout,
  onUpdateExtraWorkout,
  onDeleteExtraWorkout,
  onSaveReflection,
  onSaveAttendance,
  onCompleteDay,
  forceCompletedStatus = false,
}: {
  user: UserProfile;
  currentProgram: ProgramItem | null;
  overviewEnrollment: EnrollmentItem | null;
  overviewPlan: ProgramDailyPlan | null;
  liveDay: ProgramDayItem | null;
  currentDay: ProgramDayItem | null;
  historyDays: PlanDay[];
  standaloneDays: PlanDay[];
  autoOpenTaskNonce: number;
  completedDaysCount: number;
  skippedDaysCount: number;
  dayChecklists: Record<string, string[]>;
  overlappingTrainingCount: number;
  bodyMetricLogs: BodyMetricPoint[];
  setBodyMetricLogs: Dispatch<SetStateAction<BodyMetricPoint[]>>;
  streakStats: { streakDays: number; graceDaysRemaining: number };
  planOptions: { programId: string; title: string }[];
  programById: Map<string, ProgramItem>;
  overlayDay: (d: ProgramDayItem) => ProgramDayItem;
  setDayCompletedOverride: Dispatch<SetStateAction<Record<string, boolean>>>;
  setCustomSubmissionsByTaskId: Dispatch<
    SetStateAction<Record<string, NonNullable<ProgramDayCustomTaskDTO["submission"]>>>
  >;
  onBackToHome: () => void;
  onOpenDetails: (prog: ProgramItem) => void;
  onViewAllPrograms: () => void;
  onSelectPlan: (programId: string) => void;
  onExplore: () => void;
  onViewHistory: () => void;
  onOpenGrowthAnalytics: () => void;
  onToggleCheck: (task: string, dayId: string, isRepUpdate?: boolean) => Promise<void>;
  onSyncChecklist: (tasks: string[], dayId: string) => Promise<boolean>;
  onSelectWorkout: (workout: string, dayId: string, resetChecklist?: boolean) => Promise<boolean>;
  onOpenVideo: (dayId: string) => Promise<boolean>;
  onSaveWorkoutNotes: (notes: string, dayId: string) => Promise<boolean>;
  onSaveSleep: (
    bedtime: string,
    wakeTime: string,
    minutes: number,
    dayId?: string,
    sleepFeeling?: string,
    explicitDateKey?: string
  ) => Promise<boolean>;
  onSaveMeal: (
    compliance: string,
    notes: string,
    dayId?: string,
    explicitDateKey?: string
  ) => Promise<boolean>;
  onSaveWater: (
    waterMl: number,
    dayId?: string,
    explicitDateKey?: string,
    urineColor?: string | null
  ) => Promise<boolean>;
  onSaveSteps: (stepsCount: number, dayId?: string, explicitDateKey?: string) => Promise<boolean>;
  onLogSelfBodyWeight: (weightKg: number, waistCm?: number | null, heightCm?: number | null) => Promise<boolean>;
  onAddExtraWorkout: (payload: {
    logDate: string;
    activityType: "run" | "strength" | "hiit" | "mobility" | "cycling" | "swim" | "custom";
    title: string;
    durationMinutes: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
    programDayId?: string | null;
  }) => Promise<boolean>;
  onUpdateExtraWorkout: (payload: {
    id: string;
    logDate: string;
    title?: string;
    durationMinutes?: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
  }) => Promise<boolean>;
  onDeleteExtraWorkout: (
    id: string,
    logDate: string,
    programDayId?: string | null
  ) => Promise<boolean>;
  onSaveReflection: (reflection: string, happiness: number, dayId: string) => Promise<boolean>;
  onSaveAttendance: (feedback: string, dayId: string) => Promise<boolean>;
  onCompleteDay: (dayId: string) => Promise<boolean>;
  forceCompletedStatus?: boolean;
}) {
  return (
    <MyPlanOverview
      globalMonthlyDays={standaloneDays}
      autoOpenTaskNonce={autoOpenTaskNonce}
      onBackToHome={onBackToHome}
      program={
        overviewEnrollment && currentProgram
          ? {
              id: currentProgram.id,
              title: currentProgram.title,
              batchNumber: currentProgram.batchNumber ?? overviewEnrollment.batchNumber ?? null,
              coachName: currentProgram.coachName,
              coachTitle: currentProgram.coachTitle,
              organizationName: currentProgram.organizationName,
              organizationLogo: currentProgram.organizationLogo,
              category: currentProgram.category,
              difficultyLevel: currentProgram.difficultyLevel,
              description: currentProgram.description,
              locationType: currentProgram.locationType,
              city: currentProgram.city,
              venueAddress: currentProgram.venueAddress,
              equipment: currentProgram.equipment,
              durationDays: currentProgram.durationDays,
              coverImage: currentProgram.coverImage || overviewEnrollment.coverImage || null,
              introVideoUrl: currentProgram.introVideoUrl || null,
              startDate: overviewEnrollment.startDate,
              endDate: overviewEnrollment.endDate,
              communityLink: overviewEnrollment.communityLink,
              scientificReferences: currentProgram.scientificReferences || [],
              totalDays: currentProgram.days.length || currentProgram.durationDays || 0,
              isCompleted:
                (forceCompletedStatus && overviewEnrollment.status !== "ACTIVE") ||
                isCohortEnded(
                  overviewEnrollment.startDate,
                  overviewEnrollment.endDate,
                  overviewEnrollment.dayCount,
                  overviewEnrollment.locationType || currentProgram.locationType,
                  currentProgram.days
                ),
              isUpcoming:
                (!forceCompletedStatus || overviewEnrollment.status === "ACTIVE") &&
                !isCohortEnded(
                  overviewEnrollment.startDate,
                  overviewEnrollment.endDate,
                  overviewEnrollment.dayCount,
                  overviewEnrollment.locationType || currentProgram.locationType,
                  currentProgram.days
                ) &&
                isCohortUpcoming(
                  overviewEnrollment.startDate || currentProgram.startDate,
                  overviewEnrollment.locationType || currentProgram.locationType
                ),
              targetState: currentProgram.targetState || null,
              methodology: currentProgram.methodology || null,
              expectedBenefits: currentProgram.expectedBenefits || [],
              programGuidelines: currentProgram.programGuidelines || [],
              dailyCommitment: currentProgram.dailyCommitment || null,
            }
          : null
      }
      plan={overviewPlan}
      day={liveDay}
      stats={{
        completed: completedDaysCount,
        skipped: skippedDaysCount,
        remaining:
          currentProgram?.days.filter((d) => !d.isPast2359 && !d.userProgress?.isCompleted)
            .length || 0,
        segments: (currentProgram?.days || []).map((d) =>
          d.userProgress?.isCompleted
            ? ("done" as const)
            : d.isCalendarUnlocked && !d.isPast2359
              ? ("today" as const)
              : d.isPast2359
                ? ("skipped" as const)
                : ("upcoming" as const)
        ),
      }}
      onOpenDetails={() => {
        const prog = overviewEnrollment?.programId
          ? programById.get(overviewEnrollment.programId)
          : undefined;
        if (prog) onOpenDetails(prog);
      }}
      onSaveWorkoutNotes={onSaveWorkoutNotes}
      historyDays={historyDays}
      allProgramDays={(currentProgram?.days || []).map(overlayDay)}
      checklist={currentDay ? dayChecklists[currentDay.id] : undefined}
      onSelectWorkout={onSelectWorkout}
      onOpenVideo={onOpenVideo}
      onExplore={onExplore}
      onViewHistory={onViewHistory}
      onToggleCheck={onToggleCheck}
      onSyncChecklist={onSyncChecklist}
      onSaveSleep={onSaveSleep}
      onSaveMeal={onSaveMeal}
      onSaveWater={(waterMl, dayId, urineColor) => onSaveWater(waterMl, dayId, undefined, urineColor)}
      onSaveSteps={onSaveSteps}
      onLogSelfBodyWeight={onLogSelfBodyWeight}
      onAddExtraWorkout={onAddExtraWorkout}
      onUpdateExtraWorkout={onUpdateExtraWorkout}
      onDeleteExtraWorkout={onDeleteExtraWorkout}
      overlappingTrainingCount={overlappingTrainingCount}
      onSaveReflection={onSaveReflection}
      onSaveAttendance={onSaveAttendance}
      onCompleteDay={onCompleteDay}
      bodyMetricLogs={bodyMetricLogs}
      userName={user.fullName}
      userAvatarUrl={user.avatarUrl}
      userEmail={user.email}
      userGender={user.gender}
      userAge={user.age}
      streakDays={streakStats.streakDays}
      graceDaysRemaining={streakStats.graceDaysRemaining}
      onOpenGrowthAnalytics={onOpenGrowthAnalytics}
      plans={planOptions}
      selectedProgramId={overviewEnrollment?.programId ?? ""}
      onViewAllPrograms={onViewAllPrograms}
      onSelectPlan={onSelectPlan}
      onCustomTaskSubmitted={(dayId, customTaskId, submission, dayCompleted) => {
        setCustomSubmissionsByTaskId((prev) => ({
          ...prev,
          [customTaskId]: submission,
        }));
        if (typeof dayCompleted === "boolean") {
          setDayCompletedOverride((prev) => ({
            ...prev,
            [dayId]: dayCompleted,
          }));
        }
        const metrics = extractBodyMetricsFromValues(submission.values);
        if (metrics && currentProgram) {
          setBodyMetricLogs((prev) => {
            const idx = prev.findIndex(
              (m) => m.programDayId === dayId && m.source === "CUSTOM_TASK"
            );
            const nextPoint: BodyMetricPoint = {
              id: idx >= 0 ? prev[idx].id : `local-${dayId}`,
              programId: currentProgram.id,
              programDayId: dayId,
              source: "CUSTOM_TASK",
              weightKg: metrics.weightKg ?? null,
              heightCm: metrics.heightCm ?? null,
              waistCm: metrics.waistCm ?? null,
              chestCm: metrics.chestCm ?? null,
              hipsCm: metrics.hipsCm ?? null,
              bodyFatPct: metrics.bodyFatPct ?? null,
              restingHr: metrics.restingHr ?? null,
              notes: metrics.notes ?? null,
              recordedAt: submission.updatedAt || new Date().toISOString(),
            };
            if (idx >= 0) {
              return prev.map((m, i) => (i === idx ? nextPoint : m));
            }
            return [...prev, nextPoint];
          });
        }
      }}
    />
  );
}

export function buildProgramOverviewProps({
  user,
  autoOpenTaskNonce,
  overviewPlan,
  liveDay,
  historyDays,
  enrollment,
  metrics,
  loader,
  progress,
  actions,
  onBackToHome,
  onViewAllPrograms,
  onSelectPlan,
  onExplore,
  onViewHistory,
  onOpenGrowthAnalytics,
}: {
  user: UserProfile;
  autoOpenTaskNonce: number;
  overviewPlan: ProgramDailyPlan | null;
  liveDay: ProgramDayItem | null;
  historyDays: PlanDay[];
  enrollment: {
    currentProgram: ProgramItem | null;
    currentDay: ProgramDayItem | null;
    completedDaysCount: number;
    skippedDaysCount: number;
  };
  metrics: {
    overviewEnrollment: EnrollmentItem | null;
    standaloneDays: PlanDay[];
    overlappingTrainingCount: number;
    streakStats: { streakDays: number; graceDaysRemaining: number };
    planOptions: { programId: string; title: string }[];
  };
  loader: {
    bodyMetricLogs: BodyMetricPoint[];
    setBodyMetricLogs: Dispatch<SetStateAction<BodyMetricPoint[]>>;
    programById: Map<string, ProgramItem>;
  };
  progress: {
    dayChecklists: Record<string, string[]>;
    overlayDay: (d: ProgramDayItem) => ProgramDayItem;
    setDayCompletedOverride: Dispatch<SetStateAction<Record<string, boolean>>>;
    setCustomSubmissionsByTaskId: Dispatch<
      SetStateAction<Record<string, NonNullable<ProgramDayCustomTaskDTO["submission"]>>>
    >;
    handleToggleChecklist: (task: string, dayId: string, isRepUpdate?: boolean) => Promise<void>;
    handleSyncChecklist: (tasks: string[], dayId: string) => Promise<boolean>;
    handleSelectWorkout: (workout: string, dayId: string, resetChecklist?: boolean) => Promise<boolean>;
    handleOpenVideo: (dayId: string) => Promise<boolean>;
    handleSaveWorkoutNotes: (notes: string, dayId: string) => Promise<boolean>;
    handleSaveSleep: ComponentProps<typeof DashboardProgramOverview>["onSaveSleep"];
    handleSaveMeal: ComponentProps<typeof DashboardProgramOverview>["onSaveMeal"];
    handleSaveWater: ComponentProps<typeof DashboardProgramOverview>["onSaveWater"];
    handleSaveSteps: ComponentProps<typeof DashboardProgramOverview>["onSaveSteps"];
    handleAddExtraWorkout: ComponentProps<typeof DashboardProgramOverview>["onAddExtraWorkout"];
    handleUpdateExtraWorkout: ComponentProps<typeof DashboardProgramOverview>["onUpdateExtraWorkout"];
    handleDeleteExtraWorkout: ComponentProps<typeof DashboardProgramOverview>["onDeleteExtraWorkout"];
    handleSaveReflection: (reflection: string, happiness: number, dayId: string) => Promise<boolean>;
    handleSaveEventFeedback: (feedback: string, dayId: string) => Promise<boolean>;
    handleCompleteProgramDay: (dayId: string) => Promise<boolean>;
  };
  actions: {
    setDetailedProgram: Dispatch<SetStateAction<ProgramItem | null>>;
    handleLogSelfBodyWeight: (weightKg: number, waistCm?: number | null) => Promise<boolean>;
  };
  onBackToHome: () => void;
  onViewAllPrograms: () => void;
  onSelectPlan: (id: string) => void;
  onExplore: () => void;
  onViewHistory: () => void;
  onOpenGrowthAnalytics: () => void;
}): ComponentProps<typeof DashboardProgramOverview> {
  return {
    user,
    currentProgram: enrollment.currentProgram,
    overviewEnrollment: metrics.overviewEnrollment,
    overviewPlan,
    liveDay,
    currentDay: enrollment.currentDay,
    historyDays,
    standaloneDays: metrics.standaloneDays,
    autoOpenTaskNonce,
    completedDaysCount: enrollment.completedDaysCount,
    skippedDaysCount: enrollment.skippedDaysCount,
    dayChecklists: progress.dayChecklists,
    overlappingTrainingCount: metrics.overlappingTrainingCount,
    bodyMetricLogs: loader.bodyMetricLogs,
    setBodyMetricLogs: loader.setBodyMetricLogs,
    streakStats: metrics.streakStats,
    planOptions: metrics.planOptions,
    programById: loader.programById,
    overlayDay: progress.overlayDay,
    setDayCompletedOverride: progress.setDayCompletedOverride,
    setCustomSubmissionsByTaskId: progress.setCustomSubmissionsByTaskId,
    onBackToHome,
    onOpenDetails: (prog) => actions.setDetailedProgram(prog),
    onViewAllPrograms,
    onSelectPlan,
    onExplore,
    onViewHistory,
    onOpenGrowthAnalytics,
    onToggleCheck: progress.handleToggleChecklist,
    onSyncChecklist: progress.handleSyncChecklist,
    onSelectWorkout: progress.handleSelectWorkout,
    onOpenVideo: progress.handleOpenVideo,
    onSaveWorkoutNotes: progress.handleSaveWorkoutNotes,
    onSaveSleep: progress.handleSaveSleep,
    onSaveMeal: progress.handleSaveMeal,
    onSaveWater: progress.handleSaveWater,
    onSaveSteps: progress.handleSaveSteps,
    onLogSelfBodyWeight: actions.handleLogSelfBodyWeight,
    onAddExtraWorkout: progress.handleAddExtraWorkout,
    onUpdateExtraWorkout: progress.handleUpdateExtraWorkout,
    onDeleteExtraWorkout: progress.handleDeleteExtraWorkout,
    onSaveReflection: progress.handleSaveReflection,
    onSaveAttendance: progress.handleSaveEventFeedback,
    onCompleteDay: progress.handleCompleteProgramDay,
  };
}
