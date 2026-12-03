"use client";

import type { ComponentProps } from "react";
import dynamic from "next/dynamic";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import { MyPlanOverview, type PlanDay } from "../tabs/MyPlanTab";
import type { MyPlanIndexItem } from "../tabs/my-plan/myPlanUtils";
import type { EnrollmentItem } from "../types";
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
  extractStandaloneDateKey,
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
  extractStandaloneDateKey: (dayId?: string) => string;
  allActiveEnrollments: EnrollmentItem[];
  programOverviewProps: ComponentProps<typeof DashboardProgramOverview>;
}) {
  const {
    user,
    bodyMetricLogs,
    streakStats,
    onExplore,
    onOpenGrowthAnalytics,
    onSaveSleep,
    onSaveMeal,
    onSaveWater,
    onSaveSteps,
    onLogSelfBodyWeight,
    onAddExtraWorkout,
    onUpdateExtraWorkout,
    onDeleteExtraWorkout,
  } = programOverviewProps;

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
            onSaveSleep(bed, wake, mins, undefined, feeling, extractStandaloneDateKey(dayId))
          }
          onSaveMeal={(comp, notes, dayId) =>
            onSaveMeal(comp, notes, undefined, extractStandaloneDateKey(dayId))
          }
          onSaveWater={(waterMl, dayId, urineColor) =>
            onSaveWater(waterMl, undefined, extractStandaloneDateKey(dayId), urineColor)
          }
          onSaveSteps={(stepsCount, dayId) =>
            onSaveSteps(stepsCount, undefined, extractStandaloneDateKey(dayId))
          }
          onLogSelfBodyWeight={onLogSelfBodyWeight}
          onAddExtraWorkout={(payload) =>
            onAddExtraWorkout({ ...payload, programDayId: null })
          }
          onUpdateExtraWorkout={onUpdateExtraWorkout}
          onDeleteExtraWorkout={(id, logDate) =>
            onDeleteExtraWorkout(id, logDate, null)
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
