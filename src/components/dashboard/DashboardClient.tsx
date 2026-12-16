"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatWibDateKey } from "@/wellness/utils/timezone";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { MyPlanSubView } from "./tabs/my-plan/MyPlanHeader";
import type { ExploreViewMode } from "./tabs/ExplorePlanTab";
import type { HeaderProfileMenuActions } from "./tabs/shared";
import type { ProfileView } from "./tabs/profile/ProfileSectionForms";
import { useDashboardProgress } from "./useDashboardProgress";
import type { EnrollmentItem, ProgramDayItem, ProgramItem, UserProfile } from "./types";
import type { DashboardProps } from "./sections/dashboardUtils";
import { useDashboardAsyncLoader } from "./sections/useDashboardAsyncLoader";
import { useDashboardEnrollmentState } from "./sections/useDashboardEnrollmentState";
import { useDashboardActions } from "./sections/useDashboardActions";
import { useDashboardMetricsData } from "./sections/useDashboardMetricsData";
import { DashboardMainNotices, DashboardTopHeaderAndDock } from "./sections/DashboardNavigation";
import { DashboardHomeSection } from "./sections/DashboardHomeSection";
import { buildProgramOverviewProps } from "./sections/DashboardProgramOverview";
import { DashboardExploreSection } from "./sections/DashboardExploreSection";
import { DashboardProgramsSection } from "./sections/DashboardProgramsSection";
import { DashboardProfileSection } from "./sections/DashboardProfileSection";
import { DashboardModalsSection } from "./sections/DashboardModalsSection";

export type { EnrollmentItem, ProgramDayItem, ProgramItem, UserProfile };

export function DashboardClient({
  user,
  myPrograms: initialMyPrograms,
  allPrograms: initialAllPrograms,
  dailyPlans: initialDailyPlans,
  initialBodyMetricLogs = [],
  initialDailyLogs = [],
  initialLoggedDateKeys = [],
  trackingAccess: initialTrackingAccess,
  trackingPassPlans: initialTrackingPassPlans = [],
  initialAsyncLoad = false,
  initialHomeLoaded = false,
}: DashboardProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Always land on Home (my_plan) first on launch.
  const [activeTab, setActiveTab] = useState<"my_plan" |"all_plan" |"my_programs" |"profile">("my_plan");
  const [visitedTabs, setVisitedTabs] = useState<Record<string, boolean>>({ my_plan: true });
  const selectTab = useCallback((nextTab: "my_plan" |"all_plan" |"my_programs" |"profile") => {
    setActiveTab(nextTab);
    setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
  }, []);

  const [myPlanView, setMyPlanView] = useState<MyPlanSubView>("intro");
  const [myProgramsView, setMyProgramsView] = useState<"list" |"detail">("list");
  const [lastMyPlanPage, setLastMyPlanPage] = useState<"intro" |"all" |"ongoing" |"upcoming" |"done">("intro");
  const [exploreView, setExploreView] = useState<ExploreViewMode>("intro");
  const [profileViewMode, setProfileViewMode] = useState<"intro" |"menu">("menu");
  const [profileSubViewActive, setProfileSubViewActive] = useState(false);
  const [profileResetNonce, setProfileResetNonce] = useState(0);
  const [profileTargetSection, setProfileTargetSection] = useState<{ view: ProfileView; nonce: number } | null>(null);
  const [showGrowthAnalytics, setShowGrowthAnalytics] = useState(false);
  const [autoOpenTaskNonce, setAutoOpenTaskNonce] = useState(0);

  const loader = useDashboardAsyncLoader({
    activeTab,
    initialMyPrograms,
    initialAllPrograms,
    initialDailyPlans,
    initialBodyMetricLogs,
    initialDailyLogs,
    initialLoggedDateKeys,
    initialTrackingAccess,
    initialTrackingPassPlans,
    initialAsyncLoad,
    initialHomeLoaded,
  });

  const enrollment = useDashboardEnrollmentState({
    myPrograms: loader.myPrograms,
    allPrograms: loader.allPrograms,
    dailyLogs: loader.dailyLogs,
    trackingAccessState: loader.trackingAccessState,
    trackingAccessUntil: user.trackingAccessUntil,
    programById: loader.programById,
  });

  const actions = useDashboardActions({
    userId: user.id,
    myPrograms: loader.myPrograms,
    allActiveEnrollments: enrollment.allActiveEnrollments,
    hasInitialActivePlan: enrollment.hasInitialActivePlan,
    isProgramsLoading: loader.isProgramsLoading,
    programById: loader.programById,
    resolveProgramDetail: loader.resolveProgramDetail,
    setBodyMetricLogs: loader.setBodyMetricLogs,
    triggerDashboardRefresh: loader.triggerDashboardRefresh,
    selectTab,
    setSelectedProgId: enrollment.setSelectedProgIdState,
    setAutoOpenTaskNonce,
    setMyProgramsView,
  });

  const progress = useDashboardProgress({
    currentProgram: enrollment.currentProgram,
    calendarDay: enrollment.currentDay,
    initialDailyLogs: loader.dailyLogs,
    setActionNotice: actions.setActionNotice,
    onRefresh: () => loader.triggerDashboardRefresh(false),
  });

  const todayWibDateKey = formatWibDateKey(new Date());
  const metrics = useDashboardMetricsData({
    todayWibDateKey,
    activeEnrollments: enrollment.activeEnrollments,
    allActiveEnrollments: enrollment.allActiveEnrollments,
    allJoinedEnrollments: enrollment.allJoinedEnrollments,
    myEnrolledPrograms: enrollment.myEnrolledPrograms,
    programById: loader.programById,
    selectedProgId: enrollment.selectedProgId,
    dailyLogsByDate: progress.dailyLogsByDate,
    loggedDateKeys: loader.loggedDateKeys,
    overlayDay: progress.overlayDay,
    ensureDateRangeLoaded: progress.ensureDateRangeLoaded,
  });

  // Centralized navigation helpers (single source of truth across all tabs, headers & modals)
  const scrollTop = (smooth = false) => window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
  const selectProgram = (programId: string) => {
    enrollment.setSelectedProgIdState(programId);
    loader.setIsOverHero(true);
    scrollTop();
  };
  const openProgramDetail = (programId: string, openTask = false, smooth = false) => {
    enrollment.setSelectedProgIdState(programId);
    setAutoOpenTaskNonce(openTask ? Date.now() : 0);
    setMyProgramsView("detail");
    selectTab("my_programs");
    loader.setIsOverHero(true);
    scrollTop(smooth);
  };
  const openMyProgramsList = () => {
    setAutoOpenTaskNonce(0);
    setMyProgramsView("list");
    selectTab("my_programs");
    loader.setIsOverHero(true);
    scrollTop();
  };
  const goToExploreCatalog = () => {
    setExploreView("catalog");
    selectTab("all_plan");
    scrollTop(true);
  };
  const openProfileSection = (view: ProfileView | null = null, smooth = false) => {
    selectTab("profile");
    setProfileViewMode("menu");
    setProfileTargetSection(view ? { view, nonce: Date.now() } : null);
    scrollTop(smooth);
  };

  const profileMenuActions: HeaderProfileMenuActions = {
    onEditProfile: () => openProfileSection("basic"),
    onAddAccount: actions.handleAddAccount,
    onLogout: actions.handleSignOut,
  };

  const overviewPlan = metrics.overviewEnrollment
    ? loader.dailyPlans.find((p) => p.programId === metrics.overviewEnrollment!.programId) ?? null
    : null;
  const liveDay = enrollment.currentDay ? progress.overlayDay(enrollment.currentDay) : null;
  const historyDays = (enrollment.currentProgram?.days || [])
    .filter((d, i) => i < enrollment.todayIndex || d.isPast2359 || !!d.userProgress?.isCompleted)
    .map(progress.overlayDay);

  const sharedProgramOverviewProps = buildProgramOverviewProps({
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
    onBackToHome: () => (activeTab === "my_programs" ? openMyProgramsList() : openHomeIntro()),
    onViewAllPrograms: () => {
      if (activeTab === "my_programs") setMyProgramsView("list");
      else {
        setLastMyPlanPage("all");
        setMyPlanView("all");
      }
      scrollTop(true);
    },
    onSelectPlan: selectProgram,
    onExplore: goToExploreCatalog,
    onViewHistory: () => openProfileSection("inbox_history", true),
    onOpenGrowthAnalytics: () => setShowGrowthAnalytics(true),
  });

  const openHomeIntro = (smooth = false) => {
    setMyPlanView("intro");
    selectTab("my_plan");
    loader.setIsOverHero(true);
    scrollTop(smooth);
  };
  const handleBackNav = (subView: MyPlanSubView) => {
    if (activeTab === "my_programs") openMyProgramsList();
    else {
      setMyPlanView(subView);
      loader.setIsOverHero(true);
      scrollTop();
    }
  };
  const handleTabDockClick = (
    key: "my_plan" |"all_plan" |"my_programs" |"profile",
    alreadyOnIndex: boolean
  ) => {
    if (alreadyOnIndex) {
      loader.setIsOverHero(true);
      scrollTop(true);
      loader.triggerTabButtonReload(key);
      return;
    }
    selectTab(key);
    if (key === "my_plan") setMyPlanView("intro");
    else if (key === "all_plan") setExploreView("intro");
    else if (key === "my_programs") {
      setAutoOpenTaskNonce(0);
      setMyProgramsView("list");
    } else if (key === "profile") {
      setProfileViewMode("menu");
      setProfileResetNonce((n) => n + 1);
    }
    loader.setIsOverHero(true);
    scrollTop();
  };

  const isFullBleedFirstPage = activeTab === "all_plan" && exploreView === "intro";

  return (
    <div
      className={`member-dashboard-unboxed min-h-screen flex flex-col relative font-sans ${
        isDark ? "dark dashboard-dark-canvas text-zinc-100" : "text-zinc-900"
      }`}
    >
      <div
        aria-hidden="true"
        style={{ backgroundColor: "var(--app-bg)" }}
        className="fixed inset-0 pointer-events-none z-0"
      />
      <DashboardTopHeaderAndDock
        user={user}
        activeTab={activeTab}
        myPlanView={myPlanView}
        lastMyPlanPage={lastMyPlanPage}
        myProgramsView={myProgramsView}
        exploreView={exploreView}
        profileSubViewActive={profileSubViewActive}
        isHeaderVisible={
          loader.isHeaderVisible ||
          Boolean(actions.detailedProgram) ||
          actions.isProgramDetailLoading ||
          Boolean(actions.qrisInvoice)
        }
        solidHeader={
          Boolean(actions.detailedProgram) ||
          actions.isProgramDetailLoading ||
          Boolean(actions.qrisInvoice)
        }
        reloadingTabKey={loader.reloadingTabKey}
        isPendingRefresh={loader.isPendingRefresh}
        allActiveEnrollments={enrollment.allActiveEnrollments}
        planOptions={metrics.planOptions}
        overviewEnrollment={metrics.overviewEnrollment}
        profileMenuActions={profileMenuActions}
        onSelectProgram={selectProgram}
        onBackToIntro={() => handleBackNav("intro")}
        onBackToIndex={() => handleBackNav(lastMyPlanPage)}
        onBackExploreToIntro={() => setExploreView("intro")}
        onBackProfileToRoot={() => setProfileResetNonce((n) => n + 1)}
        onExplore={goToExploreCatalog}
        onOpenProfile={() => openProfileSection(null)}
        onTabButtonClick={handleTabDockClick}
      />

      <main
        style={{
          paddingTop: isFullBleedFirstPage ? "0px" : "calc(4.5rem + env(safe-area-inset-top))",
          paddingBottom: isFullBleedFirstPage ? "0px" : "calc(5.25rem + env(safe-area-inset-bottom, 0px))",
        }}
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8 flex-1 w-full flex flex-col"
      >
        <DashboardMainNotices
          activeTab={activeTab}
          myProgramsView={myProgramsView}
          hasOverlayOpen={
            Boolean(actions.detailedProgram) ||
            actions.isProgramDetailLoading ||
            Boolean(actions.qrisInvoice)
          }
          dashboardPullDistance={loader.dashboardPullDistance}
          isTabRefreshing={loader.isTabRefreshing}
          actionNotice={actions.actionNotice}
        />

        <DashboardHomeSection
          isActive={activeTab === "my_plan"}
          showHomeHub={myPlanView === "intro"}
          isHomeLoading={loader.isHomeLoading}
          resolvedTrackingAccess={enrollment.resolvedTrackingAccess}
          trackingPassPlans={loader.trackingPassPlans}
          onSelectTrackingPass={actions.handleOpenTrackingPassCheckout}
          passCheckoutLoadingId={actions.passCheckoutLoadingId}
          myPlanIndexItems={metrics.myPlanIndexItems}
          onOpenProfile={() => openProfileSection(null)}
          onOpenMyPrograms={openMyProgramsList}
          onOpenProgram={(id) => openProgramDetail(id, false)}
          onOpenProgramTask={(id) => openProgramDetail(id, true)}
          standaloneTodayDay={metrics.standaloneTodayDay}
          selectedHomeDateKey={metrics.selectedHomeDateKey}
          todayWibDateKey={todayWibDateKey}
          onSelectHomeDate={metrics.handleSelectHomeDate}
          onOpenMetricsSubtab={metrics.handleOpenHomeMetricsSubtab}
          standaloneDays={metrics.standaloneDays}
          standaloneDaysWithSelected={metrics.standaloneDaysWithSelected}
          extractStandaloneDateKey={metrics.extractStandaloneDateKey}
          allActiveEnrollments={enrollment.allActiveEnrollments}
          programOverviewProps={sharedProgramOverviewProps}
        />

        <DashboardExploreSection
          visitedOrActive={Boolean(visitedTabs.all_plan || activeTab === "all_plan")}
          isActive={activeTab === "all_plan"}
          isHeaderVisible={
          loader.isHeaderVisible ||
          Boolean(actions.detailedProgram) ||
          actions.isProgramDetailLoading ||
          Boolean(actions.qrisInvoice)
        }
          exploreRefreshSignal={loader.exploreRefreshSignal}
          exploreView={exploreView}
          onChangeViewMode={setExploreView}
          enrollingId={actions.enrollingId}
          user={user}
          onOpenProfile={() => openProfileSection(null)}
          profileMenuActions={profileMenuActions}
          onRegister={(id) => actions.handleOpenQrisCheckout(id)}
          onViewDetails={actions.openProgramDetailById}
          onOpenPlan={(id) => openProgramDetail(id, false, true)}
        />

        <DashboardProgramsSection
          visitedOrActive={Boolean(visitedTabs.my_programs || activeTab === "my_programs")}
          isActive={activeTab === "my_programs"}
          myProgramsView={myProgramsView}
          isHeaderVisible={
          loader.isHeaderVisible ||
          Boolean(actions.detailedProgram) ||
          actions.isProgramDetailLoading ||
          Boolean(actions.qrisInvoice)
        }
          isProgramsLoading={loader.isProgramsLoading}
          myPlanIndexItems={metrics.myPlanIndexItems}
          user={user}
          onOpenProfile={() => openProfileSection(null)}
          profileMenuActions={profileMenuActions}
          onExplore={goToExploreCatalog}
          onOpenProgram={(id) => openProgramDetail(id, false)}
          onOpenProgramTask={(id) => openProgramDetail(id, true)}
          allJoinedEnrollments={enrollment.allJoinedEnrollments}
          trackingPassPlans={loader.trackingPassPlans}
          onSelectTrackingPass={actions.handleOpenTrackingPassCheckout}
          passCheckoutLoadingId={actions.passCheckoutLoadingId}
          programOverviewProps={sharedProgramOverviewProps}
        />

        <DashboardProfileSection
          visitedOrActive={Boolean(visitedTabs.profile || activeTab === "profile")}
          isActive={activeTab === "profile"}
          user={user}
          isHeaderVisible={
          loader.isHeaderVisible ||
          Boolean(actions.detailedProgram) ||
          actions.isProgramDetailLoading ||
          Boolean(actions.qrisInvoice)
        }
          profileViewMode={profileViewMode}
          onChangeViewMode={setProfileViewMode}
          profileResetNonce={profileResetNonce}
          onSubViewChange={setProfileSubViewActive}
          profileTargetSection={profileTargetSection}
          profileMenuActions={profileMenuActions}
          onLogout={actions.handleSignOut}
          onDeleteAccount={() => actions.setDeleteModalOpen(true)}
          onResumePayment={(programId) => void actions.handleOpenQrisCheckout(programId)}
        />
      </main>

      <DashboardModalsSection
        user={user}
        activeTab={activeTab}
        myPrograms={loader.myPrograms}
        programById={loader.programById}
        trackingPassPlans={loader.trackingPassPlans}
        resolvedTrackingAccess={enrollment.resolvedTrackingAccess}
        showFirstTimeTour={actions.showFirstTimeTour}
        onFinishFirstTimeTour={actions.handleFinishFirstTimeTour}
        deleteModalOpen={actions.deleteModalOpen}
        onCloseDeleteModal={() => actions.setDeleteModalOpen(false)}
        onAccountDeleted={() => router.push("/?deleted=true")}
        qrisInvoice={actions.qrisInvoice}
        onCloseQrisInvoice={() => actions.setQrisInvoice(null)}
        onQrisSuccess={(targetId, wasTrackingPass, notice) => {
          actions.setQrisInvoice(null);
          if (wasTrackingPass) {
            openHomeIntro();
            actions.setActionNotice(notice, 4000);
          } else {
            openProgramDetail(targetId, false);
          }
          loader.triggerDashboardRefresh(false);
        }}
        showGrowthAnalytics={showGrowthAnalytics}
        onCloseGrowthAnalytics={() => setShowGrowthAnalytics(false)}
        onOpenRenewalHome={() => openHomeIntro(true)}
        detailedProgram={actions.detailedProgram}
        isProgramDetailLoading={actions.isProgramDetailLoading}
        enrollingProgramId={actions.enrollingId}
        onCloseDetailedProgram={actions.closeProgramDetail}
        onOpenDetailedPlan={(id) => {
          actions.setDetailedProgram(null);
          openProgramDetail(id, false);
        }}
        onEnrollDetailedProgram={async (id) => {
          const opened = await actions.handleOpenQrisCheckout(id);
          if (opened) actions.setDetailedProgram(null);
        }}
      />
    </div>
  );
}
