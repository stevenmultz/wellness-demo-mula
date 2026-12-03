"use client";

import type { ComponentProps } from "react";
import dynamic from "next/dynamic";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { MyPlanIndexItem } from "../tabs/my-plan/myPlanUtils";
import type { HeaderProfileMenuActions } from "../tabs/shared";
import type { EnrollmentItem, UserProfile } from "../types";
import { DashboardTabChunkSkeleton } from "./dashboardUtils";
import { DashboardProgramOverview } from "./DashboardProgramOverview";

const MyProgramsTab = dynamic(
  () => import("../tabs/MyProgramsTab").then((m) => m.MyProgramsTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);
const MyPlanNoPlanPage = dynamic(
  () => import("../tabs/my-plan/MyPlanNoPlanPage").then((m) => m.MyPlanNoPlanPage),
  { ssr: false }
);

export function DashboardProgramsSection({
  visitedOrActive,
  isActive,
  myProgramsView,
  isHeaderVisible,
  isProgramsLoading,
  myPlanIndexItems,
  user,
  onOpenProfile,
  profileMenuActions,
  onExplore,
  onOpenProgram,
  onOpenProgramTask,
  allJoinedEnrollments,
  trackingPassPlans,
  onSelectTrackingPass,
  passCheckoutLoadingId,
  programOverviewProps,
}: {
  visitedOrActive: boolean;
  isActive: boolean;
  myProgramsView: "list" | "detail";
  isHeaderVisible: boolean;
  isProgramsLoading: boolean;
  myPlanIndexItems: MyPlanIndexItem[];
  user: UserProfile;
  onOpenProfile: () => void;
  profileMenuActions: HeaderProfileMenuActions;
  onExplore: () => void;
  onOpenProgram: (programId: string) => void;
  onOpenProgramTask: (programId: string) => void;
  allJoinedEnrollments: EnrollmentItem[];
  trackingPassPlans: TrackingPassPlanDTO[];
  onSelectTrackingPass: (planId: string) => void;
  passCheckoutLoadingId: string | null;
  programOverviewProps: ComponentProps<typeof DashboardProgramOverview>;
}) {
  if (!visitedOrActive) return null;

  return (
    <div className={isActive ? "flex-1 flex flex-col" : "hidden"} hidden={!isActive}>
      {myProgramsView === "list" ? (
        <MyProgramsTab
          headerVisible={isHeaderVisible}
          isLoading={isProgramsLoading}
          enrolledPrograms={myPlanIndexItems}
          profileAvatarUrl={user.avatarUrl}
          profileName={user.fullName}
          profileEmail={user.email}
          onOpenProfile={onOpenProfile}
          profileMenuActions={profileMenuActions}
          onExplore={onExplore}
          onOpenProgram={onOpenProgram}
          onOpenProgramTask={onOpenProgramTask}
        />
      ) : allJoinedEnrollments.length === 0 ? (
        <MyPlanNoPlanPage
          onExplore={onExplore}
          trackingPassPlans={trackingPassPlans}
          onSelectTrackingPass={onSelectTrackingPass}
          checkoutLoadingPlanId={passCheckoutLoadingId}
        />
      ) : (
        <DashboardProgramOverview {...programOverviewProps} forceCompletedStatus />
      )}
    </div>
  );
}
