"use client";

import type { ComponentProps } from "react";
import dynamic from "next/dynamic";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { BodyMetricPoint } from "../tabs/BodyProgressWidget";
import { MyPlanOverview, type PlanDay } from "../tabs/MyPlanTab";
import type { MyPlanIndexItem } from "../tabs/my-plan/myPlanUtils";
import type { EnrollmentItem, UserProfile } from "../types";
import { DashboardProgramOverview } from "./DashboardProgramOverview";

const MyPlanNoPlanPage = dynamic(
  () => import("../tabs/my-plan/MyPlanNoPlanPage").then((m) => m.MyPlanNoPlanPage),
  { ssr: false }
);

export function DashboardHomeSection({
  isActive,
  showHomeHub,
  isHomeLoading,
  resolvedTrackingAccess,
  trackingPassPlans,
  onSelectTrackingPass,
  passCheckoutLoadingId,
  myPlanIndexItems,
  onOpenProfile,
  onOpenMyPrograms,
  onOpenProgram,
  onOpenProgramTask,
  standaloneTodayDay,
  selectedHomeDateKey,
  todayWibDateKey,
  onSelectHomeDate,
  onOpenMetricsSubtab,
  standaloneDays,
  standaloneDaysWithSelected,
  onExplore,
  extractStandaloneDateKey,
  handleSaveSleep,
  handleSaveMeal,
  handleSaveWater,
  handleSaveSteps,
  handleLogSelfBodyWeight,
  handleAddExtraWorkout,
  handleUpdateExtraWorkout,
  handleDeleteExtraWorkout,
  bodyMetricLogs,
  user,
  streakStats,
  onOpenGrowthAnalytics,
  allActiveEnrollments,
  programOverviewProps,
}: {
  isActive: boolean;
  showHomeHub: boolean;
  isHomeLoading: boolean;
  resolvedTrackingAccess: TrackingAccessStatusDTO;
  trackingPassPlans: TrackingPassPlanDTO[];
  onSelectTrackingPass: (planId: string) => void;
  passCheckoutLoadingId: string | null;
  myPlanIndexItems: MyPlanIndexItem[];
  onOpenProfile: () => void;
  onOpenMyPrograms: () => void;
  onOpenProgram: (programId: string) => void;
  onOpenProgramTask: (programId: string) => void;
  standaloneTodayDay: PlanDay | null;
  selectedHomeDateKey: string;
  todayWibDateKey: string;
  onSelectHomeDate: (dateKey: string) => void;
  onOpenMetricsSubtab: () => void;
  standaloneDays: PlanDay[];
  standaloneDaysWithSelected: PlanDay[];
  onExplore: () => void;
  extractStandaloneDateKey: (dayId?: string) => string;
  handleSaveSleep: (
    bedtime: string,
    wakeTime: string,
    minutes: number,
    dayId?: string,
    sleepFeeling?: string,
    explicitDateKey?: string
  ) => Promise<boolean>;
  handleSaveMeal: (
    compliance: string,
    notes: string,
    dayId?: string,
    explicitDateKey?: string
  ) => Promise<boolean>;
  handleSaveWater: (
    waterMl: number,
    dayId?: string,
    explicitDateKey?: string,
    urineColor?: string | null
  ) => Promise<boolean>;
  handleSaveSteps: (stepsCount: number, dayId?: string, explicitDateKey?: string) => Promise<boolean>;
  handleLogSelfBodyWeight: (weightKg: number, waistCm?: number | null) => Promise<boolean>;
  handleAddExtraWorkout: (payload: {
    logDate: string;
    activityType: "run" | "strength" | "hiit" | "mobility" | "cycling" | "swim" | "custom";
    title: string;
    durationMinutes: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
    programDayId?: string | null;
  }) => Promise<boolean>;
  handleUpdateExtraWorkout: (payload: {
    id: string;
    logDate: string;
    title?: string;
    durationMinutes?: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
  }) => Promise<boolean>;
  handleDeleteExtraWorkout: (
    id: string,
    logDate: string,
    programDayId?: string | null
  ) => Promise<boolean>;
  bodyMetricLogs: BodyMetricPoint[];
  user: UserProfile;
  streakStats: { streakDays: number; graceDaysRemaining: number };
  onOpenGrowthAnalytics: () => void;
  allActiveEnrollments: EnrollmentItem[];
  programOverviewProps: ComponentProps<typeof DashboardProgramOverview>;
}) {
  return (
    <div className={isActive ? "flex-1 flex flex-col" : "hidden"} hidden={!isActive}>
      {showHomeHub ? (
        <MyPlanOverview
          isStandalone
          isHomeLoading={isHomeLoading}
          isSubscribed={resolvedTrackingAccess.canWriteDailyLogs}
          trackingAccess={resolvedTrackingAccess}
          trackingPassPlans={trackingPassPlans}
          onSelectTrackingPass={onSelectTrackingPass}
          checkoutLoadingPlanId={passCheckoutLoadingId}
          enrolledPrograms={myPlanIndexItems}
          onOpenProfile={onOpenProfile}
          onOpenMyPrograms={onOpenMyPrograms}
          onOpenProgram={onOpenProgram}
          onOpenProgramTask={onOpenProgramTask}
          program={null}
          plan={null}
          day={standaloneTodayDay}
          homeSelectedDateKey={selectedHomeDateKey}
          todayDateKey={todayWibDateKey}
          onSelectHomeDate={onSelectHomeDate}
          onOpenMetricsSubtab={onOpenMetricsSubtab}
          stats={{
            completed: 0,
            skipped: 0,
            remaining: standaloneDays.length,
            segments: [],
          }}
          checklist={undefined}
          historyDays={standaloneDaysWithSelected}
          allProgramDays={standaloneDaysWithSelected}
          globalMonthlyDays={standaloneDays}
          onExplore={onExplore}
          onOpenDetails={() => {}}
          onToggleCheck={async () => {}}
          onSelectWorkout={async () => false}
          onOpenVideo={async () => false}
          onSaveSleep={(bed, wake, mins, dayId, feeling) =>
            handleSaveSleep(bed, wake, mins, undefined, feeling, extractStandaloneDateKey(dayId))
          }
          onSaveMeal={(comp, notes, dayId) =>
            handleSaveMeal(comp, notes, undefined, extractStandaloneDateKey(dayId))
          }
          onSaveWater={(waterMl, dayId, urineColor) =>
            handleSaveWater(waterMl, undefined, extractStandaloneDateKey(dayId), urineColor)
          }
          onSaveSteps={(stepsCount, dayId) =>
            handleSaveSteps(stepsCount, undefined, extractStandaloneDateKey(dayId))
          }
          onLogSelfBodyWeight={handleLogSelfBodyWeight}
          onAddExtraWorkout={(payload) =>
            handleAddExtraWorkout({ ...payload, programDayId: null })
          }
          onUpdateExtraWorkout={handleUpdateExtraWorkout}
          onDeleteExtraWorkout={(id, logDate) =>
            handleDeleteExtraWorkout(id, logDate, null)
          }
          onSaveAttendance={async () => false}
          onSaveWorkoutNotes={async () => false}
          onCompleteDay={async () => false}
          bodyMetricLogs={bodyMetricLogs}
          userName={user.fullName}
          userAvatarUrl={user.avatarUrl}
          userEmail={user.email}
          userGender={user.gender}
          userAge={user.age}
          streakDays={streakStats.streakDays}
          graceDaysRemaining={streakStats.graceDaysRemaining}
          onOpenGrowthAnalytics={onOpenGrowthAnalytics}
        />
      ) : allActiveEnrollments.length === 0 ? (
        <MyPlanNoPlanPage
          onExplore={onExplore}
          trackingPassPlans={trackingPassPlans}
          onSelectTrackingPass={onSelectTrackingPass}
          checkoutLoadingPlanId={passCheckoutLoadingId}
        />
      ) : (
        <DashboardProgramOverview {...programOverviewProps} />
      )}
    </div>
  );
}
