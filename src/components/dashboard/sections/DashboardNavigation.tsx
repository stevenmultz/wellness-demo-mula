"use client";

import { AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { MyPlanHeader, type MyPlanSubView } from "../tabs/my-plan/MyPlanHeader";
import { type HeaderProfileMenuActions, PullToRefreshBanner } from "../tabs/shared";
import {
  FillCompassIcon,
  FillDumbbellIcon,
  FillHomeIcon,
  FillUserIcon,
} from "../tabs/sharedFillIcons";
import type { ActionNotice, EnrollmentItem, UserProfile } from "../types";
import type { ExploreViewMode } from "../tabs/ExplorePlanTab";

export function DashboardTopHeaderAndDock({
  user,
  activeTab,
  myPlanView,
  lastMyPlanPage,
  myProgramsView,
  exploreView,
  profileSubViewActive,
  isHeaderVisible,
  reloadingTabKey,
  isPendingRefresh,
  allActiveEnrollments,
  planOptions,
  overviewEnrollment,
  profileMenuActions,
  onSelectProgram,
  onBackToIntro,
  onBackToIndex,
  onExplore,
  onOpenProfile,
  onTabButtonClick,
}: {
  user: UserProfile;
  activeTab: "my_plan" | "all_plan" | "my_programs" | "profile";
  myPlanView: MyPlanSubView;
  lastMyPlanPage: "intro" | "all" | "ongoing" | "upcoming" | "done";
  myProgramsView: "list" | "detail";
  exploreView: ExploreViewMode;
  profileSubViewActive: boolean;
  isHeaderVisible: boolean;
  reloadingTabKey: "my_plan" | "all_plan" | "my_programs" | "profile" | null;
  isPendingRefresh: boolean;
  allActiveEnrollments: EnrollmentItem[];
  planOptions: { programId: string; title: string }[];
  overviewEnrollment: EnrollmentItem | null;
  profileMenuActions: HeaderProfileMenuActions;
  onSelectProgram: (programId: string) => void;
  onBackToIntro: () => void;
  onBackToIndex: () => void;
  onExplore: () => void;
  onOpenProfile: () => void;
  onTabButtonClick: (
    key: "my_plan" | "all_plan" | "my_programs" | "profile",
    alreadyOnIndex: boolean
  ) => void;
}) {
  const { t } = useLocale();

  return (
    <>
      {(activeTab === "my_plan" ||
        (activeTab === "my_programs" && myProgramsView === "detail")) && (
        <MyPlanHeader
          visible={isHeaderVisible}
          overlay={false}
          mode={
            activeTab === "my_programs"
              ? "detail"
              : allActiveEnrollments.length === 0
                ? "empty"
                : myPlanView
          }
          plans={planOptions}
          selectedProgramId={overviewEnrollment?.programId ?? ""}
          avatarUrl={user.avatarUrl}
          userName={user.fullName}
          userEmail={user.email}
          onSelect={onSelectProgram}
          onBackToIntro={onBackToIntro}
          onBackToIndex={onBackToIndex}
          onExplore={onExplore}
          onOpenProfile={onOpenProfile}
          profileMenuActions={profileMenuActions}
        />
      )}

      <nav
        aria-label="Primary"
        style={{
          paddingBottom: "max(calc(env(safe-area-inset-bottom) - 16px), 2px)",
        }}
        className="dashboard-nav-boxed fixed bottom-0 left-0 right-0 z-50 font-geometric transition-colors duration-200 bg-[#FAFAFA]/95 backdrop-blur-md border-t border-zinc-200/80"
      >
        <div className="max-w-md mx-auto px-4 pt-1.5 pb-0.5">
          <div className="h-10 flex items-center gap-1.5">
            {(
              [
                { key: "my_plan", label: "Home", Icon: FillHomeIcon },
                { key: "all_plan", label: t.nav.explore, Icon: FillCompassIcon },
                { key: "my_programs", label: "My Program", Icon: FillDumbbellIcon },
                { key: "profile", label: t.nav.profile, Icon: FillUserIcon },
              ] as const
            ).map(({ key, label, Icon }) => {
              const active = activeTab === key;
              const alreadyOnIndex =
                active &&
                ((key === "my_plan" && myPlanView === "intro") ||
                  (key === "all_plan" && exploreView === "intro") ||
                  (key === "my_programs" && myProgramsView === "list") ||
                  (key === "profile" && !profileSubViewActive));
              const isActivelyLoading =
                active && (reloadingTabKey === key || isPendingRefresh);
              const btnStateClass = active
                ? "border-zinc-300 bg-white text-zinc-950 shadow-xs"
                : "border-transparent bg-transparent text-zinc-400 hover:text-zinc-900";

              return (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onTabButtonClick(key, alreadyOnIndex)}
                  className={`${
                    active ? "flex-[1.6] px-3 gap-1.5" : "flex-1"
                  } h-9 rounded-xl border flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer ${btnStateClass}`}
                >
                  {isActivelyLoading ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  ) : (
                    <Icon className={active ? "w-4 h-4 shrink-0" : "w-5 h-5 shrink-0"} />
                  )}
                  {active && (
                    <span className="text-xs font-geometric font-semibold tracking-tight whitespace-nowrap">
                      {label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}

export function DashboardMainNotices({
  activeTab,
  myProgramsView,
  dashboardPullDistance,
  isTabRefreshing,
  actionNotice,
}: {
  activeTab: "my_plan" | "all_plan" | "my_programs" | "profile";
  myProgramsView: "list" | "detail";
  dashboardPullDistance: number;
  isTabRefreshing: boolean;
  actionNotice: ActionNotice | null;
}) {
  return (
    <>
      {activeTab !== "all_plan" && (
        <PullToRefreshBanner
          pullDistance={dashboardPullDistance}
          refreshing={isTabRefreshing}
        />
      )}
      {actionNotice && (
        <div
          style={{
            top:
              activeTab === "my_programs" && myProgramsView === "detail"
                ? "calc(4.25rem + env(safe-area-inset-top))"
                : undefined,
          }}
          className={`${
            activeTab === "my_programs" && myProgramsView === "detail"
              ? "fixed left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md shadow-xl"
              : "mb-4"
          } bg-zinc-200/80 dark:bg-white/10 p-4 rounded-2xl text-xs font-medium flex items-center gap-2.5 animate-in fade-in font-mono ${
            actionNotice.type === "error"
              ? "text-red-700 dark:text-red-300"
              : "text-zinc-900 dark:text-zinc-100"
          }`}
        >
          {actionNotice.type === "error" ? (
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 text-zinc-900 dark:text-white shrink-0" />
          )}
          <span>{actionNotice.text}</span>
        </div>
      )}
    </>
  );
}
