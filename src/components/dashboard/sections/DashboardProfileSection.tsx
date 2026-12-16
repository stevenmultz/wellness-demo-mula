"use client";

import dynamic from "next/dynamic";
import type { ProfileView } from "../tabs/profile/ProfileSectionForms";
import type { HeaderProfileMenuActions } from "../tabs/shared";
import type { UserProfile } from "../types";
import { DashboardTabChunkSkeleton } from "./dashboardUtils";

const ProfileTab = dynamic(
  () => import("../tabs/ProfileTab").then((m) => m.ProfileTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);

export function DashboardProfileSection({
  visitedOrActive,
  isActive,
  user,
  isHeaderVisible,
  profileViewMode,
  onChangeViewMode,
  profileResetNonce,
  onSubViewChange,
  profileTargetSection,
  profileMenuActions,
  onLogout,
  onDeleteAccount,
  onResumePayment,
}: {
  visitedOrActive: boolean;
  isActive: boolean;
  user: UserProfile;
  isHeaderVisible: boolean;
  profileViewMode: "intro" |"menu";
  onChangeViewMode: (mode: "intro" |"menu") => void;
  profileResetNonce: number;
  onSubViewChange: (active: boolean) => void;
  profileTargetSection: { view: ProfileView; nonce: number } | null;
  profileMenuActions: HeaderProfileMenuActions;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onResumePayment?: (programId: string) => void;
}) {
  if (!visitedOrActive) return null;

  return (
    <div className={isActive ? "flex-1 flex flex-col" : "hidden"} hidden={!isActive}>
      <ProfileTab
        user={user}
        headerVisible={isHeaderVisible}
        viewMode={profileViewMode}
        onChangeViewMode={onChangeViewMode}
        resetNonce={profileResetNonce}
        onSubViewChange={onSubViewChange}
        targetSection={profileTargetSection}
        profileMenuActions={profileMenuActions}
        onLogout={onLogout}
        onDeleteAccount={onDeleteAccount}
        onResumePayment={onResumePayment}
      />
    </div>
  );
}
