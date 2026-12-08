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
  const isHomeOverlay = activeTab === "my_plan" && myPlanView === "intro";

  return (
    <>
      {(activeTab === "my_plan" ||
        (activeTab === "my_programs" && myProgramsView === "detail")) && (
        <MyPlanHeader
          visible={isHeaderVisible}
          overlay={isHomeOverlay}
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

      {/* Bottom Edge Mask Blur Fade behind & above the floating dock */}
      <div
        aria-hidden="true"
        style={{
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          maskImage:
            "linear-gradient(to top, black 0%, black 28%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0.36) 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 0%, black 28%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0.36) 78%, transparent 100%)",
          transform: "translate3d(0, 0, 0)",
        }}
        className={`pointer-events-none fixed inset-x-0 bottom-0 h-44 sm:h-48 z-40 ${
          isHomeOverlay
            ? "bg-gradient-to-t from-black/90 via-black/55 to-transparent"
            : "bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/80 to-transparent"
        }`}
      />

      <div
        style={{
          bottom: "max(0.85rem, calc(env(safe-area-inset-bottom, 0px) - 0.15rem))",
          transform: "translate3d(0, 0, 0)",
        }}
        className="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
      >
        <nav
          aria-label="Primary"
          className="dashboard-nav-boxed pointer-events-auto flex items-center justify-center gap-3.5"
        >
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

            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                title={label}
                aria-current={active ? "page" : undefined}
                onClick={() => onTabButtonClick(key, alreadyOnIndex)}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer ${
                  active
                    ? "bg-white text-zinc-950 border border-white shadow-[0_10px_28px_-4px_rgba(255,255,255,0.32),0_12px_24px_-6px_rgba(0,0,0,0.48)] scale-110"
                    : "bg-[#121215]/95 border border-white/12 text-zinc-400 hover:text-white shadow-[0_8px_18px_-6px_rgba(0,0,0,0.45)]"
                }`}
              >
                {isActivelyLoading ? (
                  <Loader2 className="w-5 h-5 shrink-0 animate-spin" />
                ) : (
                  <Icon className="w-5 h-5 shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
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
