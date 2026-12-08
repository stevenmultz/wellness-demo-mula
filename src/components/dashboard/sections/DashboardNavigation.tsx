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

      {/* Bottom Edge Mask Blur Fade under the floating dock */}
      <div
        aria-hidden="true"
        style={{
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          maskImage: "linear-gradient(to top, black 0%, rgba(0,0,0,0.7) 48%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 0%, rgba(0,0,0,0.7) 48%, transparent 100%)",
        }}
        className={`pointer-events-none fixed inset-x-0 bottom-0 h-24 z-40 ${
          isHomeOverlay
            ? "bg-gradient-to-t from-black/45 via-black/15 to-transparent"
            : "bg-gradient-to-t from-[#FAFAFA]/85 via-[#FAFAFA]/40 to-transparent"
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
          className="dashboard-nav-boxed pointer-events-auto w-full max-w-sm font-geometric rounded-2xl bg-[#0d0d0f] border border-white/10 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.45)] p-1.5"
        >
          <div className="h-10 flex items-center gap-1">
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
                  className={`${
                    active
                      ? "flex-[1.75] px-3 bg-[#1e1e22] border border-white/10 text-white"
                      : "flex-1 px-0 bg-transparent border border-transparent text-zinc-500 hover:text-zinc-300"
                  } h-10 rounded-xl flex items-center justify-center overflow-hidden transition-[flex-grow,background-color,border-color,color,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer`}
                >
                  {isActivelyLoading ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  ) : (
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                  )}
                  <span
                    aria-hidden={!active}
                    className={`text-[10.5px] font-geometric font-semibold uppercase tracking-[0.06em] whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      active ? "max-w-[84px] opacity-100 ml-1.5" : "max-w-0 opacity-0 ml-0"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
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
