"use client";

import dynamic from "next/dynamic";
import type { ExploreViewMode } from "../tabs/ExplorePlanTab";
import type { HeaderProfileMenuActions } from "../tabs/shared";
import type { UserProfile } from "../types";
import { DashboardTabChunkSkeleton, TabSafeBoundary } from "./dashboardUtils";

const ExplorePlanTab = dynamic(
  () => import("../tabs/ExplorePlanTab").then((m) => m.ExplorePlanTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);

export function DashboardExploreSection({
  visitedOrActive,
  isActive,
  isHeaderVisible,
  exploreRefreshSignal,
  exploreView,
  onChangeViewMode,
  enrollingId,
  user,
  onOpenProfile,
  profileMenuActions,
  onRegister,
  onViewDetails,
  onOpenPlan,
}: {
  visitedOrActive: boolean;
  isActive: boolean;
  isHeaderVisible: boolean;
  exploreRefreshSignal: number;
  exploreView: ExploreViewMode;
  onChangeViewMode: (view: ExploreViewMode) => void;
  enrollingId: string | null;
  user: UserProfile;
  onOpenProfile: () => void;
  profileMenuActions: HeaderProfileMenuActions;
  onRegister: (programId: string) => void;
  onViewDetails: (programId: string) => void;
  onOpenPlan: (programId: string) => void;
}) {
  if (!visitedOrActive) return null;

  return (
    <div className={isActive ? "flex-1 flex flex-col" : "hidden"} hidden={!isActive}>
      <TabSafeBoundary tabName="Explore">
        <ExplorePlanTab
          headerVisible={isHeaderVisible}
          isActive={isActive}
          refreshSignal={exploreRefreshSignal}
          viewMode={exploreView}
          onChangeViewMode={onChangeViewMode}
          registeringId={enrollingId}
          profileAvatarUrl={user.avatarUrl}
          profileName={user.fullName}
          profileEmail={user.email}
          onOpenProfile={onOpenProfile}
          profileMenuActions={profileMenuActions}
          onRegister={onRegister}
          onViewDetails={onViewDetails}
          onOpenPlan={onOpenPlan}
        />
      </TabSafeBoundary>
    </div>
  );
}
