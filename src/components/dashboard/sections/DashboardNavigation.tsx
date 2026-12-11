"use client";

import { AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { MyPlanSubView } from "../tabs/my-plan/MyPlanHeader";
import {
  BrandWordmark,
  FloatingHeader,
  HeaderBackButton,
  HeaderNotificationButton,
  type HeaderProfileMenuActions,
  PullToRefreshBanner,
} from "../tabs/shared";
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
  onBackToIndex: _onBackToIndex,
  onBackExploreToIntro,
  onBackProfileToRoot,
  onExplore: _onExplore,
  onOpenProfile: _onOpenProfile,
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
  onBackExploreToIntro: () => void;
  onBackProfileToRoot: () => void;
  onExplore: () => void;
  onOpenProfile: () => void;
  onTabButtonClick: (
    key: "my_plan" | "all_plan" | "my_programs" | "profile",
    alreadyOnIndex: boolean
  ) => void;
}) {
  const { t } = useLocale();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isMyPlanSubView =
    activeTab === "my_plan" &&
    (myPlanView === "all" ||
      myPlanView === "ongoing" ||
      myPlanView === "upcoming" ||
      myPlanView === "done" ||
      myPlanView === "detail");
  const isProgramsDetail = activeTab === "my_programs" && myProgramsView === "detail";
  const isExploreSubView = activeTab === "all_plan" && exploreView !== "intro";
  const isProfileSubView = activeTab === "profile" && profileSubViewActive;

  const backHandler =
    isMyPlanSubView || isProgramsDetail
      ? onBackToIntro
      : isExploreSubView
        ? onBackExploreToIntro
        : isProfileSubView
          ? onBackProfileToRoot
          : null;

  return (
    <>
      <FloatingHeader visible={isHeaderVisible}>
        {backHandler ? (
          <HeaderBackButton
            overlay={isDark}
            onClick={backHandler}
            ariaLabel={t.common.back}
          />
        ) : (
          <BrandWordmark light={isDark} />
        )}

        <HeaderNotificationButton light={isDark} />
      </FloatingHeader>

      {/* Bottom Edge Mask Blur Fade behind & above the floating dock */}
      <div
        aria-hidden="true"
        style={{
          background: isDark
            ? "linear-gradient(to top, var(--app-bg) 0%, rgba(8, 9, 11, 0.65) 55%, transparent 100%)"
            : "linear-gradient(to top, var(--app-bg) 0%, rgba(250, 250, 250, 0.68) 55%, transparent 100%)",
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          maskImage:
            "linear-gradient(to top, black 0%, black 28%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0.36) 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 0%, black 28%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0.36) 78%, transparent 100%)",
          transform: "translate3d(0, 0, 0)",
        }}
        className="pointer-events-none fixed inset-x-0 bottom-0 h-44 sm:h-48 z-40"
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
              { key: "my_programs", label: "My Coaching", Icon: FillDumbbellIcon },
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
                className={`w-12 h-12 rounded-2xl border-0 flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer ${
                  active
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-[0_10px_28px_-4px_rgba(0,0,0,0.22),0_12px_24px_-6px_rgba(0,0,0,0.18)] dark:shadow-[0_10px_28px_-4px_rgba(255,255,255,0.28),0_12px_24px_-6px_rgba(0,0,0,0.48)] scale-110"
                    : "bg-white/95 text-zinc-500 hover:text-zinc-950 dark:bg-[#121215]/95 dark:text-zinc-400 dark:hover:text-white shadow-[0_8px_18px_-6px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(0,0,0,0.45)]"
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
