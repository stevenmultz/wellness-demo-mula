"use client";

import { Component, type ReactNode, useState, useEffect, useRef, useCallback, useMemo, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import type { QrisInvoiceData } from "@/components/checkout/QrisCheckoutModal";
import { wellnessEnrollProgram } from "@/wellness/actions/account";
import { wellnessLogSelfBodyMetric } from "@/wellness/actions/daily-log";
import {
  wellnessCreateTrackingPassCheckout,
  type TrackingPassPlanDTO,
} from "@/wellness/actions/tracking-pass";
import { wellnessSignOut } from "@/wellness/actions/auth";
import type { DailyLogDTO } from "@/wellness/services/daily-log";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import { resolvePublicBadge } from "@/wellness/utils/timeline";
import {
  WIB_OFFSET_MS,
  addWibDays,
  formatDateOnlyKey,
  formatWibDateKey,
  getWibCalendarDate,
  parseWibDateKey,
} from "@/wellness/utils/timezone";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import { extractBodyMetricsFromValues } from "@/wellness/utils/custom-tasks";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { BodyMetricPoint } from "./tabs/BodyProgressWidget";
import { computeTrainingDayRatio } from "@/wellness/utils/wellness-metrics";
import { MyPlanHeader, type MyPlanSubView } from "./tabs/my-plan/MyPlanHeader";
import { evaluateDayTaskState, type PlanDay } from "./tabs/my-plan/myPlanUtils";
import type { ExploreViewMode } from "./tabs/ExplorePlanTab";
import {
  PullToRefreshBanner,
  usePullToRefresh,
  type HeaderProfileMenuActions,
} from "./tabs/shared";
import type { ProfileView } from "./tabs/profile/ProfileSectionForms";
import { useDashboardProgress } from "./useDashboardProgress";
import type {
  EnrollmentItem,
  ProgramDayItem,
  ProgramItem,
  UserProfile,
} from "./types";
import {
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import {
  FillCompassIcon,
  FillDumbbellIcon,
  FillHomeIcon,
  FillUserIcon,
} from "./tabs/sharedFillIcons";

export type {
  EnrollmentItem,
  ProgramDayItem,
  ProgramItem,
  UserProfile,
};

function DashboardTabChunkSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading section"
      className="flex-1 w-full space-y-4 pt-2 pb-16"
    >
      <div className="h-8 w-44 rounded-xl skeleton-block" />
      <div className="h-36 w-full rounded-2xl skeleton-block" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="h-40 rounded-2xl skeleton-block" />
        <div className="h-40 rounded-2xl skeleton-block" />
      </div>
    </div>
  );
}

const MyPlanOverview = dynamic(
  () => import("./tabs/MyPlanTab").then((m) => m.MyPlanOverview)
);
const MyPlanNoPlanPage = dynamic(
  () => import("./tabs/my-plan/MyPlanNoPlanPage").then((m) => m.MyPlanNoPlanPage)
);
const ExplorePlanTab = dynamic(
  () => import("./tabs/ExplorePlanTab").then((m) => m.ExplorePlanTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);
const MyProgramsTab = dynamic(
  () => import("./tabs/MyProgramsTab").then((m) => m.MyProgramsTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);
const ProfileTab = dynamic(
  () => import("./tabs/ProfileTab").then((m) => m.ProfileTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);
const QrisCheckoutModal = dynamic(
  () => import("@/components/checkout/QrisCheckoutModal").then((m) => m.QrisCheckoutModal),
  { ssr: false }
);
const GrowthAnalyticsView = dynamic(
  () => import("./tabs/GrowthAnalyticsView").then((m) => m.GrowthAnalyticsView),
  { ssr: false }
);
const ProgramDetailView = dynamic(
  () => import("./tabs/ProgramDetailView").then((m) => m.ProgramDetailView),
  { ssr: false }
);
const DeleteAccountModal = dynamic(
  () => import("./DeleteAccountModal").then((m) => m.DeleteAccountModal),
  { ssr: false }
);
const FirstTimeAppTour = dynamic(
  () => import("./FirstTimeAppTour").then((m) => m.FirstTimeAppTour),
  { ssr: false }
);

function isCohortEnded(
  startDate?: string | Date | null,
  endDate?: string | Date | null,
  dayCount?: number,
  locationType?: string | null,
  days?: ProgramItem["days"]
) {
  void locationType;
  if (days && days.length > 0 && days.every((d) => !!d.userProgress?.isCompleted)) {
    return true;
  }
  if (!startDate && !endDate) {
    return false;
  }
  const nowMs = Date.now();
  if (endDate) {
    const { year, month, date } = getWibCalendarDate(endDate);
    const endWibCutoffMs = Date.UTC(year, month, date, 23, 59, 59, 999) - WIB_OFFSET_MS;
    return nowMs > endWibCutoffMs;
  }
  if (startDate && dayCount) {
    const { year, month, date } = getWibCalendarDate(startDate);
    const endWibCutoffMs = Date.UTC(year, month, date + Math.max(0, dayCount - 1), 23, 59, 59, 999) - WIB_OFFSET_MS;
    return nowMs > endWibCutoffMs;
  }
  return false;
}

function findCurrentProgramDayIndex(days: ProgramItem["days"] | undefined): number {
  if (!days || days.length === 0) return -1;
  const hasCalendarSchedule = days.some((d) => Boolean(d.unlockDate));
  if (hasCalendarSchedule) {
    const liveIdx = days.findIndex((d) => d.isCalendarUnlocked && !d.isPast2359);
    if (liveIdx >= 0) return liveIdx;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].isCalendarUnlocked) return i;
    }
    return 0;
  }
  const incompleteIdx = days.findIndex((d) => !d.userProgress?.isCompleted);
  return incompleteIdx >= 0 ? incompleteIdx : days.length - 1;
}

function isCohortUpcoming(startDate?: string | Date | null, locationType?: string | null) {
  if (locationType === "ONLINE" || !startDate) return false;
  const { year, month, date } = getWibCalendarDate(startDate);
  const startWibMs = Date.UTC(year, month, date, 0, 0, 0, 0) - WIB_OFFSET_MS;
  return Date.now() < startWibMs;
}

class TabSafeBoundary extends Component<
  { tabName: string; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { tabName: string; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    console.error(`[DashboardTab:${this.props.tabName}]`, err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-medium text-zinc-900">
            Unable to render this section right now.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="h-9 px-4 rounded-full bg-zinc-950 text-white text-xs font-semibold active:scale-95 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface DashboardProps {
  user: UserProfile;
  myPrograms: EnrollmentItem[];
  allPrograms: ProgramItem[];
  dailyPlans: ProgramDailyPlan[];
  initialBodyMetricLogs?: BodyMetricPoint[];
  initialDailyLogs?: DailyLogDTO[];
  initialLoggedDateKeys?: string[];
  trackingAccess?: TrackingAccessStatusDTO;
  trackingPassPlans?: TrackingPassPlanDTO[];
  initialAsyncLoad?: boolean;
}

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
}: DashboardProps) {
  const router = useRouter();
  const { t } = useLocale();
  const [myPrograms, setMyPrograms] = useState<EnrollmentItem[]>(initialMyPrograms);
  const [allPrograms, setAllPrograms] = useState<ProgramItem[]>(initialAllPrograms);
  const [dailyPlans, setDailyPlans] = useState<ProgramDailyPlan[]>(initialDailyPlans);
  const [dailyLogs, setDailyLogs] = useState<DailyLogDTO[]>(initialDailyLogs);
  const [loggedDateKeys, setLoggedDateKeys] = useState<string[]>(initialLoggedDateKeys);
  const [trackingAccessState, setTrackingAccessState] = useState<
    TrackingAccessStatusDTO | undefined
  >(initialTrackingAccess);
  const [trackingPassPlans, setTrackingPassPlans] = useState<TrackingPassPlanDTO[]>(
    initialTrackingPassPlans
  );
  const [isHomeLoading, setIsHomeLoading] = useState<boolean>(initialAsyncLoad);
  const [isProgramsLoading, setIsProgramsLoading] = useState<boolean>(initialAsyncLoad);
  const [dashboardReloadKey, setDashboardReloadKey] = useState<number>(
    initialAsyncLoad ? 1 : 0
  );
  const [extraProgramsById, setExtraProgramsById] = useState<Record<string, ProgramItem>>({});
  const programById = useMemo(() => {
    const map = new Map<string, ProgramItem>(allPrograms.map((p) => [p.id, p]));
    for (const [id, prog] of Object.entries(extraProgramsById)) {
      if (!map.has(id)) map.set(id, prog);
    }
    return map;
  }, [allPrograms, extraProgramsById]);

  const resolveProgramDetail = useCallback(
    async (programId: string): Promise<ProgramItem | null> => {
      const cached = programById.get(programId);
      if (cached) return cached;
      try {
        const res = await fetch(`/api/programs/${encodeURIComponent(programId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return null;
        const json = (await res.json()) as { success?: boolean; program?: ProgramItem };
        if (json.success && json.program) {
          setExtraProgramsById((prev) => ({
            ...prev,
            [programId]: json.program as ProgramItem,
          }));
          return json.program;
        }
      } catch {
        // Ignore transient network errors
      }
      return null;
    },
    [programById]
  );
  const hasInitialActivePlan = myPrograms.some((e) => {
    const fullProg = programById.get(e.programId);
    return (
      e.status === "ACTIVE" &&
      !isCohortEnded(
        e.startDate,
        e.endDate,
        e.dayCount,
        e.locationType || fullProg?.locationType,
        fullProg?.days
      )
    );
  });
  const resolvedTrackingAccess: TrackingAccessStatusDTO = trackingAccessState ?? {
    mode: hasInitialActivePlan
      ? "COHORT_ACTIVE"
      : myPrograms.length > 0
        ? "EXPIRED_ARCHIVE"
        : "NEW_USER",
    canWriteDailyLogs: hasInitialActivePlan,
    trackingAccessUntil: user.trackingAccessUntil ?? null,
    daysRemaining: 0,
    hasActiveCohort: hasInitialActivePlan,
    hasAnyHistory: myPrograms.length > 0 || dailyLogs.length > 0,
  };
  const hasMaintenanceOrArchive =
    resolvedTrackingAccess.mode === "MAINTENANCE_PASS" ||
    resolvedTrackingAccess.mode === "EXPIRED_ARCHIVE";
  const initialLandingTab: "my_plan" | "all_plan" =
    hasInitialActivePlan || hasMaintenanceOrArchive ? "my_plan" : "all_plan";

  const [activeTab, setActiveTab] = useState<"my_plan" | "all_plan" | "my_programs" | "profile">(
    initialLandingTab
  );
  const [myPlanView, setMyPlanView] = useState<MyPlanSubView>("intro");
  const [myProgramsView, setMyProgramsView] = useState<"list" | "detail">("list");
  const [lastMyPlanPage, setLastMyPlanPage] = useState<"intro" | "all" | "ongoing" | "upcoming" | "done">("intro");
  const [exploreView, setExploreView] = useState<ExploreViewMode>("intro");
  const [profileViewMode, setProfileViewMode] = useState<"intro" | "menu">("menu");
  const [profileSubViewActive, setProfileSubViewActive] = useState(false);
  const [profileResetNonce, setProfileResetNonce] = useState(0);
  const [isTabRefreshing, setIsTabRefreshing] = useState(false);
  const [isPendingRefresh, startRefreshTransition] = useTransition();
  const [reloadingTabKey, setReloadingTabKey] = useState<
    "my_plan" | "all_plan" | "my_programs" | "profile" | null
  >(null);
  const [exploreRefreshSignal, setExploreRefreshSignal] = useState(0);
  const tabRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabButtonReloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [profileTargetSection, setProfileTargetSection] = useState<{
    view: ProfileView;
    nonce: number;
  } | null>(null);
  const [visitedTabs, setVisitedTabs] = useState<Record<string, boolean>>({
    [initialLandingTab]: true,
  });
  const [showGrowthAnalytics, setShowGrowthAnalytics] = useState(false);
  const [passCheckoutLoadingId, setPassCheckoutLoadingId] = useState<string | null>(null);

  useEffect(() => {
    setVisitedTabs((prev) => (prev[activeTab] ? prev : { ...prev, [activeTab]: true }));
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (tabRefreshTimerRef.current) clearTimeout(tabRefreshTimerRef.current);
      if (tabButtonReloadTimerRef.current) clearTimeout(tabButtonReloadTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (dashboardReloadKey <= 0) return;
    const controller = new AbortController();

    const loadHome = async () => {
      try {
        const res = await fetch("/api/dashboard/home", {
          signal: controller.signal,
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) return;
        if (Array.isArray(json.initialDailyLogs)) {
          setDailyLogs(json.initialDailyLogs as DailyLogDTO[]);
        }
        if (Array.isArray(json.initialLoggedDateKeys)) {
          setLoggedDateKeys(json.initialLoggedDateKeys as string[]);
        }
        if (Array.isArray(json.bodyMetricLogs)) {
          setBodyMetricLogs(json.bodyMetricLogs as BodyMetricPoint[]);
        }
        if (json.trackingAccess) {
          setTrackingAccessState((prev) => ({
            ...(json.trackingAccess as TrackingAccessStatusDTO),
            hasActiveCohort:
              (json.trackingAccess as TrackingAccessStatusDTO).hasActiveCohort ||
              Boolean(prev?.hasActiveCohort),
          }));
        }
        if (Array.isArray(json.trackingPassPlans)) {
          setTrackingPassPlans(json.trackingPassPlans as TrackingPassPlanDTO[]);
        }
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) {
          setIsHomeLoading(false);
        }
      }
    };

    const loadPrograms = async () => {
      try {
        const res = await fetch("/api/dashboard/programs", {
          signal: controller.signal,
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) return;
        if (Array.isArray(json.myPrograms)) {
          setMyPrograms(json.myPrograms as EnrollmentItem[]);
        }
        if (Array.isArray(json.allPrograms)) {
          setAllPrograms(json.allPrograms as ProgramItem[]);
        }
        if (Array.isArray(json.dailyPlans)) {
          setDailyPlans(json.dailyPlans as ProgramDailyPlan[]);
        }
        if (json.trackingAccess) {
          setTrackingAccessState(json.trackingAccess as TrackingAccessStatusDTO);
        }
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) {
          setIsProgramsLoading(false);
        }
      }
    };

    void loadHome();
    void loadPrograms();
    return () => controller.abort();
  }, [dashboardReloadKey]);

  const triggerDashboardRefresh = useCallback(
    (includeExplore = false) => {
      if (includeExplore) {
        setExploreRefreshSignal((n) => n + 1);
      } else {
        setIsTabRefreshing(true);
        if (tabRefreshTimerRef.current) clearTimeout(tabRefreshTimerRef.current);
        tabRefreshTimerRef.current = setTimeout(() => {
          setIsTabRefreshing(false);
        }, 650);
      }
      setDashboardReloadKey((k) => k + 1);
      startRefreshTransition(() => {
        router.refresh();
      });
    },
    [router]
  );

  const triggerTabButtonReload = useCallback(
    (tabKey: "my_plan" | "all_plan" | "my_programs" | "profile") => {
      setReloadingTabKey(tabKey);
      if (tabButtonReloadTimerRef.current) clearTimeout(tabButtonReloadTimerRef.current);
      tabButtonReloadTimerRef.current = setTimeout(() => {
        setReloadingTabKey(null);
      }, 600);
      if (tabKey === "all_plan") {
        setExploreRefreshSignal((n) => n + 1);
      } else if (tabKey === "my_plan" || tabKey === "my_programs") {
        setDashboardReloadKey((k) => k + 1);
      }
      startRefreshTransition(() => {
        router.refresh();
      });
    },
    [router]
  );

  const { pullDistance: dashboardPullDistance } = usePullToRefresh({
    active: activeTab !== "all_plan",
    refreshing: isTabRefreshing,
    onRefresh: () => triggerDashboardRefresh(false),
  });

  // Scroll Hide / Show for Top Header (Scroll down hides, scroll up reveals)
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [isOverHero, setIsOverHero] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const nextOverHero = currentScrollY < 160;
      setIsOverHero((prev) => (prev === nextOverHero ? prev : nextOverHero));
      if (currentScrollY > lastScrollYRef.current && currentScrollY > 40) {
        setIsHeaderVisible((prev) => (prev ? false : prev));
      } else {
        setIsHeaderVisible((prev) => (prev ? prev : true));
      }
      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Filter ONLY programs the user has enrolled in
  const enrolledProgramIds = new Set(myPrograms.map((e) => e.programId));
  const myEnrolledPrograms = useMemo(() => { const ids = new Set(myPrograms.map((e) => e.programId)); return allPrograms.filter((p) => ids.has(p.id)); }, [myPrograms, allPrograms]);

  void enrolledProgramIds;
  const allActiveEnrollments = useMemo(
    () => myPrograms.filter((e) => e.status === "ACTIVE"),
    [myPrograms]
  );
  const allJoinedEnrollments = useMemo(() => {
    const seen = new Map<string, EnrollmentItem>();
    for (const e of myPrograms) {
      if (e.status !== "ACTIVE" && e.status !== "COMPLETED" && e.status !== "EXPIRED") {
        continue;
      }
      const existing = seen.get(e.programId);
      if (!existing || (existing.status !== "ACTIVE" && e.status === "ACTIVE")) {
        seen.set(e.programId, e);
      }
    }
    return Array.from(seen.values());
  }, [myPrograms]);
  const ongoingOrUpcomingEnrollment = useMemo(() => allActiveEnrollments.find((e) => {
    const fullProg = programById.get(e.programId);
    return !isCohortEnded(
      e.startDate,
      e.endDate,
      e.dayCount,
      e.locationType || fullProg?.locationType,
      fullProg?.days
    );
  }), [allActiveEnrollments, programById]);
  const defaultProgramId = ongoingOrUpcomingEnrollment?.programId || allActiveEnrollments[0]?.programId || "";
  const [selectedProgId, setSelectedProgId] = useState<string>(defaultProgramId);
  useEffect(() => {
    if (!selectedProgId && defaultProgramId) {
      setSelectedProgId(defaultProgramId);
    }
  }, [selectedProgId, defaultProgramId]);
  const [autoOpenTaskNonce, setAutoOpenTaskNonce] = useState<number>(0);
  const [bodyMetricLogs, setBodyMetricLogs] = useState<BodyMetricPoint[]>(initialBodyMetricLogs);
  const [actionNotice, setActionNoticeState] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setActionNotice = useCallback(
    (next: { type: "success" | "error"; text: string } | null, autoDismissMs?: number) => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      setActionNoticeState(next);
      if (next && autoDismissMs) {
        noticeTimerRef.current = setTimeout(() => {
          setActionNoticeState(null);
          noticeTimerRef.current = null;
        }, autoDismissMs);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const [qrisInvoice, setQrisInvoice] = useState<QrisInvoiceData | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [showFirstTimeTour, setShowFirstTimeTour] = useState(false);

  // Program Detail Explanation Modal
  const [detailedProgram, setDetailedProgram] = useState<ProgramItem | null>(null);
  const detailRequestIdRef = useRef(0);

  const openProgramDetailById = (programId: string) => {
    const cached = programById.get(programId);
    if (cached) {
      detailRequestIdRef.current += 1;
      setDetailedProgram(cached);
      return;
    }
    const reqId = ++detailRequestIdRef.current;
    void resolveProgramDetail(programId).then((prog) => {
      if (detailRequestIdRef.current !== reqId) return;
      if (prog) {
        setDetailedProgram(prog);
      } else {
        setActionNotice(
          { type: "error", text: "Unable to load program details. Please try again." },
          4000
        );
      }
    });
  };

  const handleSignOut = async () => {
    await wellnessSignOut();
    router.push("/");
    router.refresh();
  };

  const handleAddAccount = async () => {
    await wellnessSignOut();
    router.push("/?auth=signin");
    router.refresh();
  };

  const currentProgram = useMemo(
    () =>
      myEnrolledPrograms.find((p) => p.id === selectedProgId) ||
      myEnrolledPrograms[0] ||
      null,
    [myEnrolledPrograms, selectedProgId]
  );
  const todayIndex = findCurrentProgramDayIndex(currentProgram?.days);
  const currentDay = todayIndex >= 0 ? currentProgram?.days?.[todayIndex] || null : null;
  const calendarDay = currentDay;

  const {
    dailyLogsByDate,
    ensureDateRangeLoaded,
    dayChecklists,
    overlayDay,
    setDayCompletedOverride,
    setCustomSubmissionsByTaskId,
    handleOpenVideo,
    handleSyncChecklist,
    handleToggleChecklist,
    handleSaveSleep,
    handleSelectWorkout,
    handleSaveWorkoutNotes,
    handleSaveEventFeedback,
    handleSaveMeal,
    handleSaveWater,
    handleSaveSteps,
    handleAddExtraWorkout,
    handleUpdateExtraWorkout,
    handleDeleteExtraWorkout,
    handleSaveReflection,
    handleCompleteProgramDay,
  } = useDashboardProgress({
    currentProgram,
    calendarDay,
    initialDailyLogs: dailyLogs,
    setActionNotice,
    onRefresh: () => triggerDashboardRefresh(false),
  });

  const handleOpenTrackingPassCheckout = async (planId: string) => {
    setPassCheckoutLoadingId(planId);
    try {
      const res = await wellnessCreateTrackingPassCheckout(planId);
      if (res.success && res.data) {
        if (res.data.status === "ACTIVE") {
          setActionNotice(
            { type: "success", text: `${res.data.planName} activated!` },
            4000
          );
          router.refresh();
          return;
        }
        setQrisInvoice({
          id: res.data.id,
          itemType: "TRACKING_PASS",
          programId: res.data.planId,
          programTitle: res.data.planName,
          durationDays: res.data.durationDays,
          price: res.data.price,
          status: res.data.status,
          paymentReference: res.data.paymentReference,
          qrStringOrUrl: res.data.qrStringOrUrl,
          invoiceExpiresAt: res.data.invoiceExpiresAt,
        });
      } else {
        setActionNotice(
          { type: "error", text: res.message || "Unable to initiate Tracking Pass checkout." },
          4000
        );
      }
    } catch {
      setActionNotice({ type: "error", text: "Connection interrupted. Please try again." }, 4000);
    } finally {
      setPassCheckoutLoadingId(null);
    }
  };

  const handleLogSelfBodyWeight = async (
    weightKg: number,
    waistCm?: number | null
  ): Promise<boolean> => {
    const res = await wellnessLogSelfBodyMetric({
      weightKg,
      waistCm: waistCm ?? undefined,
    });
    if (!res.success || !res.data) {
      setActionNotice(
        { type: "error", text: res.message || "Failed to log body measurement." },
        4000
      );
      return false;
    }
    setBodyMetricLogs((prev) => [
      ...prev,
      {
        id: res.data!.id,
        programId: null,
        programDayId: null,
        source: "SELF",
        weightKg: res.data!.weightKg,
        heightCm: res.data!.heightCm,
        waistCm: res.data!.waistCm,
        chestCm: null,
        hipsCm: null,
        bodyFatPct: res.data!.bodyFatPct,
        restingHr: null,
        notes: null,
        recordedAt: res.data!.recordedAt,
      },
    ]);
    setActionNotice({ type: "success", text: `Weight logged (${weightKg} kg).` }, 3000);
    return true;
  };

  const liveDay = currentDay ? overlayDay(currentDay) : null;
  const historyDays = (currentProgram?.days || [])
    .filter((d) => {
      const p = d.userProgress;
      if (!p) return false;
      return !!(
        p.bedtime ||
        p.wakeTime ||
        p.mealCompliance ||
        p.dailyReflection ||
        p.checklistCompleted ||
        p.eventFeedback ||
        p.workoutNotes ||
        p.isCompleted
      );
    })
    .map(overlayDay);

  const handleOpenQrisCheckout = async (
    programId: string,
    mode: "IN_PERSON" | "VIRTUAL" = "VIRTUAL"
  ) => {
    setEnrollingId(programId);
    try {
      const targetProg = programById.get(programId) || (await resolveProgramDetail(programId));
      if (targetProg) {
        const publicBadge = resolvePublicBadge({
          status: targetProg.status,
          locationType: targetProg.locationType,
          registrationOpenDate: targetProg.registrationOpenDate,
          registrationDeadline: targetProg.registrationDeadline,
          startDate: targetProg.startDate,
          endDate: targetProg.endDate,
          maxQuota: targetProg.maxQuota,
          enrolledCount: targetProg.enrolledCount,
        });

        if (publicBadge && publicBadge !== "Open Registration") {
          setActionNotice(
            {
              type: "error",
              text: `Registration is not open for this program (Status: ${publicBadge}).`,
            },
            4000
          );
          return;
        }
      }

      const res = await wellnessEnrollProgram(programId, mode);
      if (res.success && res.data) {
        setQrisInvoice(res.data);
      } else {
        setActionNotice(
          { type: "error", text: res.message || "Enrollment failed." },
          4000
        );
      }
    } catch {
      setActionNotice({ type: "error", text: "Connection interrupted. Please try again." }, 4000);
    } finally {
      setEnrollingId(null);
    }
  };

  const searchParams = useSearchParams();

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "unauthorized_admin") {
      setActionNotice({
        type: "error",
        text: "Access denied: Admin privileges required to access the Admin Console.",
      });
      setTimeout(() => setActionNotice(null), 5000);
    }
    const enrollId = searchParams.get("enroll");
    if (enrollId) {
      handleOpenQrisCheckout(enrollId);
    }
    const welcomeParam = searchParams.get("welcome");
    try {
      const tourKey = `zera_app_tour_v1:${user.id}`;
      const seenTour = localStorage.getItem(tourKey) === "done";
      if (welcomeParam === "1" || (!isProgramsLoading && !seenTour && myPrograms.length === 0)) {
        setShowFirstTimeTour(true);
      }
    } catch {
      if (welcomeParam === "1") {
        setShowFirstTimeTour(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isProgramsLoading, myPrograms.length]);

  // Silently preload inactive dashboard tab chunks during browser idle frames
  useEffect(() => {
    if (typeof window === "undefined") return;
    const preloadTabs = () => {
      void import("./tabs/ExplorePlanTab");
      void import("./tabs/MyProgramsTab");
      void import("./tabs/ProfileTab");
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const idleId = w.requestIdleCallback(preloadTabs, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(preloadTabs, 900);
    return () => window.clearTimeout(timer);
  }, []);

  const handleFinishFirstTimeTour = (
    targetTab?: "my_plan" | "all_plan" | "my_programs" | "notifications" | "profile"
  ) => {
    setShowFirstTimeTour(false);
    try {
      localStorage.setItem(`zera_app_tour_v1:${user.id}`, "done");
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (url.searchParams.has("welcome")) {
          url.searchParams.delete("welcome");
          window.history.replaceState({}, "", url.pathname + url.search);
        }
      }
    } catch {
      // Ignore storage or history errors
    }
    if (targetTab && !hasInitialActivePlan) {
      setActiveTab(targetTab === "notifications" ? "my_programs" : targetTab);
    }
  };

  // Hobby cron runs once a day. While this session is visible in foreground and user has active programs, ask the server (WIB clock) for due alerts.
  useEffect(() => {
    if (allActiveEnrollments.length === 0) return;
    let lastMinute = "";
    let stopped = false;
    const tick = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const wibNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const minute = wibNow.toISOString().slice(0, 16);
      if (minute === lastMinute) return;
      lastMinute = minute;
      try {
        const res = await fetch("/api/notifications/tick", { method: "POST" });
        const data = await res.json().catch(() => null);
        const sent = data?.dispatchedDetails?.[0];
        if (!stopped && res.ok && sent?.message) {
          setActionNotice(
            {
              type: "success",
              text: `[${sent.scheduledTime} WIB] ${sent.programTitle}: ${sent.message}`,
            },
            6000
          );
        }
      } catch {
        // The next visible minute retries cleanly without wasting background battery.
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void tick();
      }
    };
    void tick();
    const interval = setInterval(() => void tick(), 60000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stopped = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [setActionNotice, allActiveEnrollments.length]);

  const completedDaysCount =
    currentProgram?.days?.filter(
      (d) => !!d.userProgress?.isCompleted || (d.isPast2359 && !d.isSkipped)
    ).length || 0;
  const skippedDaysCount =
    currentProgram?.days?.filter((d) => d.isSkipped && !d.userProgress?.isCompleted).length || 0;

  // Active-status enrollments (ongoing & upcoming)
  const activeEnrollments = useMemo(() => allActiveEnrollments.filter((e) => {
    const fullProg = programById.get(e.programId);
    return !isCohortEnded(
      e.startDate,
      e.endDate,
      e.dayCount,
      e.locationType || fullProg?.locationType,
      fullProg?.days
    );
  }), [allActiveEnrollments, programById]);
  const todayWibDateKey = formatWibDateKey(new Date());
  const [selectedHomeDateKey, setSelectedHomeDateKey] = useState<string>(todayWibDateKey);
  const overlappingTrainingCount = useMemo(() => {
    let count = 0;
    for (const enr of activeEnrollments) {
      const prog = programById.get(enr.programId);
      if (!prog) continue;
      const hasTrainingToday = prog.days.some(
        (d) =>
          d.dayType === "TRAINING_DAY" &&
          (d.wibDateKey === todayWibDateKey || (d.isCalendarUnlocked && !d.isPast2359))
      );
      if (hasTrainingToday) count++;
    }
    return count;
  }, [activeEnrollments, programById, todayWibDateKey]);
  const showHomeHub = myPlanView === "intro";

  const standaloneDays = useMemo<PlanDay[]>(() => {
    const base = parseWibDateKey(todayWibDateKey);
    if (!base) return [];
    const yesterdayKey = formatDateOnlyKey(addWibDays(base, -1));

    // Pre-index all enrolled program days by WIB calendar dateKey for global 30-day Training aggregation (3/3, 2/2, etc.)
    const trainingByDate = new Map<string, { scheduled: number; completed: number }>();
    for (const prog of myEnrolledPrograms) {
      for (const rawDay of prog.days || []) {
        const d = overlayDay(rawDay);
        if (d.dayType !== "TRAINING_DAY") continue;
        const dk =
          d.wibDateKey ||
          (d.unlockDate ? formatWibDateKey(d.unlockDate) : null);
        if (!dk) continue;
        const entry = trainingByDate.get(dk) ?? { scheduled: 0, completed: 0 };
        entry.scheduled += 1;
        if (computeTrainingDayRatio(d) >= 1) {
          entry.completed += 1;
        }
        trainingByDate.set(dk, entry);
      }
    }

    const list: PlanDay[] = [];
    for (let offset = -29; offset <= 0; offset++) {
      const dt = addWibDays(base, offset);
      const dateKey = formatDateOnlyKey(dt);
      const gLog = dailyLogsByDate[dateKey] ?? null;
      const isEditable = dateKey === todayWibDateKey || dateKey === yesterdayKey;
      const tr = trainingByDate.get(dateKey) ?? { scheduled: 0, completed: 0 };

      let mealComp: string | null = null;
      if (gLog?.mealQualityMode === "ON_PLAN") mealComp = "FULL";
      else if (gLog?.mealQualityMode === "PARTIAL") mealComp = "PARTIAL";
      else if (gLog?.mealQualityMode === "OFF_TRACK") mealComp = "OFF_TRACK";
      else if (gLog?.mealQualityMode === "SELF_LOGGED") mealComp = "SELF_LOGGED";

      const serializedMealNotes =
        gLog &&
        (gLog.mealQualityMode != null ||
          gLog.caloriesKcal > 0 ||
          gLog.carbsG > 0 ||
          gLog.proteinG > 0 ||
          gLog.fatG > 0)
          ? JSON.stringify({
              mealsCount: gLog.mealsCount || 1,
              mealFeeling: gLog.mealFeeling || undefined,
              calories: gLog.caloriesKcal,
              carbsG: gLog.carbsG,
              proteinG: gLog.proteinG,
              fatG: gLog.fatG,
              mealEntries: Array.isArray(gLog.mealEntriesJson) ? gLog.mealEntriesJson : [],
            })
          : null;

      list.push({
        id: `standalone-${dateKey}`,
        dayNumber: offset + 30,
        title: "Daily Wellness",
        dayType: tr.scheduled > 0 ? "TRAINING_DAY" : "REST_DAY",
        wibDateKey: dateKey,
        unlockDate: dt.toISOString(),
        isCalendarUnlocked: true,
        isPast2359: !isEditable,
        videoUrl: null,
        videoChecklist: [],
        mealRecommendation: null,
        meetupLink: null,
        onsiteVenue: null,
        onsiteSchedule: null,
        restInstructions: null,
        customTasks: [],
        globalTrainingScheduled: tr.scheduled,
        globalTrainingCompleted: tr.completed,
        userProgress: gLog
          ? {
              videoWatched: false,
              isCompleted: false,
              checklistCompleted: null,
              bedtime: gLog.bedtime,
              wakeTime: gLog.wakeTime,
              sleepDurationMinutes: gLog.sleepDurationMinutes,
              assessmentResponse: gLog.sleepFeeling
                ? `Sleep Feeling: ${gLog.sleepFeeling}`
                : null,
              mealCompliance: mealComp,
              mealNotes: serializedMealNotes,
              waterMl: gLog.waterMl,
              urineColor: gLog.urineColor ?? null,
              stepsCount: gLog.stepsCount,
              stepsBurnedKcal: gLog.stepsBurnedKcal,
              caloriesKcal: gLog.caloriesKcal,
              carbsG: gLog.carbsG,
              proteinG: gLog.proteinG,
              fatG: gLog.fatG,
              mealQualityMode: gLog.mealQualityMode,
              extraWorkouts: gLog.extraWorkouts ?? [],
            }
          : null,
      });
    }
    return list;
  }, [todayWibDateKey, dailyLogsByDate, myEnrolledPrograms, currentProgram, overlayDay]);

  const standaloneTodayDay = standaloneDays[standaloneDays.length - 1] ?? null;

  // Build active selected Home day in O(1) if the user jumped to a date older than the 30-day window
  const standaloneDaysWithSelected = useMemo<PlanDay[]>(() => {
    if (
      !selectedHomeDateKey ||
      standaloneDays.some((d) => d.wibDateKey === selectedHomeDateKey)
    ) {
      return standaloneDays;
    }
    const selDt = parseWibDateKey(selectedHomeDateKey);
    const todayDt = parseWibDateKey(todayWibDateKey);
    if (!selDt || !todayDt) return standaloneDays;

    const yesterdayKey = formatDateOnlyKey(addWibDays(todayDt, -1));
    const isEditable =
      selectedHomeDateKey === todayWibDateKey || selectedHomeDateKey === yesterdayKey;
    const gLog = dailyLogsByDate[selectedHomeDateKey] ?? null;

    let mealComp: string | null = null;
    if (gLog?.mealQualityMode === "ON_PLAN") mealComp = "FULL";
    else if (gLog?.mealQualityMode === "PARTIAL") mealComp = "PARTIAL";
    else if (gLog?.mealQualityMode === "OFF_TRACK") mealComp = "OFF_TRACK";
    else if (gLog?.mealQualityMode === "SELF_LOGGED") mealComp = "SELF_LOGGED";

    const serializedMealNotes =
      gLog &&
      (gLog.mealQualityMode != null ||
        gLog.caloriesKcal > 0 ||
        gLog.carbsG > 0 ||
        gLog.proteinG > 0 ||
        gLog.fatG > 0)
        ? JSON.stringify({
            mealsCount: gLog.mealsCount || 1,
            mealFeeling: gLog.mealFeeling || undefined,
            calories: gLog.caloriesKcal,
            carbsG: gLog.carbsG,
            proteinG: gLog.proteinG,
            fatG: gLog.fatG,
            mealEntries: Array.isArray(gLog.mealEntriesJson) ? gLog.mealEntriesJson : [],
          })
        : null;

    const diffDaysFromToday = Math.round((selDt.getTime() - todayDt.getTime()) / 86400000);
    const extraDay: PlanDay = {
      id: `standalone-${selectedHomeDateKey}`,
      dayNumber: diffDaysFromToday + 30,
      title: "Daily Wellness",
      dayType: "REST_DAY",
      wibDateKey: selectedHomeDateKey,
      unlockDate: selDt.toISOString(),
      isCalendarUnlocked: true,
      isPast2359: !isEditable,
      videoUrl: null,
      videoChecklist: [],
      mealRecommendation: null,
      meetupLink: null,
      onsiteVenue: null,
      onsiteSchedule: null,
      restInstructions: null,
      customTasks: [],
      userProgress: gLog
        ? {
            videoWatched: false,
            isCompleted: false,
            checklistCompleted: null,
            bedtime: gLog.bedtime,
            wakeTime: gLog.wakeTime,
            sleepDurationMinutes: gLog.sleepDurationMinutes,
            assessmentResponse: gLog.sleepFeeling
              ? `Sleep Feeling: ${gLog.sleepFeeling}`
              : null,
            mealCompliance: mealComp,
            mealNotes: serializedMealNotes,
            waterMl: gLog.waterMl,
            urineColor: gLog.urineColor ?? null,
            stepsCount: gLog.stepsCount,
            stepsBurnedKcal: gLog.stepsBurnedKcal,
            caloriesKcal: gLog.caloriesKcal,
            carbsG: gLog.carbsG,
            proteinG: gLog.proteinG,
            fatG: gLog.fatG,
            mealQualityMode: gLog.mealQualityMode,
            extraWorkouts: gLog.extraWorkouts ?? [],
          }
        : null,
    };
    return [extraDay, ...standaloneDays];
  }, [selectedHomeDateKey, standaloneDays, todayWibDateKey, dailyLogsByDate]);

  const handleSelectHomeDate = useCallback(
    (nextDateKey: string) => {
      if (!nextDateKey || nextDateKey > todayWibDateKey) return;
      setSelectedHomeDateKey(nextDateKey);

      const todayDt = parseWibDateKey(todayWibDateKey);
      const targetDt = parseWibDateKey(nextDateKey);
      if (!todayDt || !targetDt) return;

      // Initial SSR already covers [today - 13 .. today]; only fetch a tiny 5-day slice on demand for older dates!
      const ssrFloorKey = formatDateOnlyKey(addWibDays(todayDt, -13));
      const sliceStartKey = formatDateOnlyKey(addWibDays(targetDt, -2));
      if (sliceStartKey < ssrFloorKey) {
        const rawEndDt = addWibDays(targetDt, 2);
        const clampedEndDt = rawEndDt.getTime() > todayDt.getTime() ? todayDt : rawEndDt;
        const sliceEndKey = formatDateOnlyKey(clampedEndDt);
        void ensureDateRangeLoaded(sliceStartKey, sliceEndKey);
      }
    },
    [todayWibDateKey, ensureDateRangeLoaded]
  );

  const handleOpenHomeMetricsSubtab = useCallback(() => {
    const todayDt = parseWibDateKey(todayWibDateKey);
    if (!todayDt) return;
    // Lazily load days [-35 .. -14] once only when the user actually opens Metrics
    const startKey = formatDateOnlyKey(addWibDays(todayDt, -35));
    const endKey = formatDateOnlyKey(addWibDays(todayDt, -14));
    void ensureDateRangeLoaded(startKey, endKey);
  }, [todayWibDateKey, ensureDateRangeLoaded]);

  const extractStandaloneDateKey = (dayId?: string) =>
    dayId?.startsWith("standalone-") ? dayId.slice("standalone-".length) : todayWibDateKey;

  const streakStats = useMemo(() => {
    const dateSet = new Set<string>(loggedDateKeys);
    for (const [dk, dl] of Object.entries(dailyLogsByDate)) {
      const hasEntry =
        (dl.sleepDurationMinutes ?? 0) > 0 ||
        Boolean(dl.bedtime && dl.wakeTime) ||
        (dl.waterMl ?? 0) > 0 ||
        (dl.stepsCount ?? 0) > 0 ||
        (dl.caloriesKcal ?? 0) > 0 ||
        (dl.mealsCount ?? 0) > 0 ||
        Boolean(dl.mealQualityMode) ||
        (dl.extraWorkouts?.length ?? 0) > 0;
      if (hasEntry) dateSet.add(dk);
      else dateSet.delete(dk);
    }

    const toDayIdx = (key: string): number | null => {
      const [y, m, d] = key.split("-").map(Number);
      if (!y || !m || !d) return null;
      return Math.floor(Date.UTC(y, m - 1, d, 12, 0, 0) / 86400000);
    };

    const todayIdx = toDayIdx(todayWibDateKey);
    if (todayIdx === null) return { streakDays: 0, graceDaysRemaining: 7 };

    const validDaysDesc = Array.from(dateSet)
      .map((k) => toDayIdx(k))
      .filter((idx): idx is number => idx !== null && idx <= todayIdx)
      .sort((a, b) => b - a);

    if (validDaysDesc.length === 0) {
      return { streakDays: 0, graceDaysRemaining: 7 };
    }

    const missedSinceLatest = todayIdx - validDaysDesc[0];
    // 1-week (7-day) grace period: missing > 7 consecutive days resets streak
    if (missedSinceLatest > 7) {
      return { streakDays: 0, graceDaysRemaining: 7 };
    }

    let count = 1;
    for (let i = 1; i < validDaysDesc.length; i++) {
      const emptyDaysBetween = validDaysDesc[i - 1] - validDaysDesc[i] - 1;
      if (emptyDaysBetween <= 7) {
        count += 1;
      } else {
        break;
      }
    }

    return {
      streakDays: count,
      graceDaysRemaining: Math.max(0, 7 - missedSinceLatest),
    };
  }, [loggedDateKeys, dailyLogsByDate, todayWibDateKey]);
  const planOptions = allJoinedEnrollments.map((e) => ({ programId: e.programId, title: e.title }));
  const myPlanIndexItems = allJoinedEnrollments.map((e) => {
    const fullProg = programById.get(e.programId);
    const days = fullProg?.days || [];
    const totalDays = days.length || e.dayCount || 0;
    const completedDays = days.filter((d) => !!overlayDay(d).userProgress?.isCompleted).length;
    const locType = e.locationType || fullProg?.locationType;
    const liveIdx = findCurrentProgramDayIndex(days);
    const liveDay = liveIdx >= 0 ? days[liveIdx] : null;
    const currentDayNumber = liveDay?.dayNumber || 0;
    const isCompleted =
      e.status !== "ACTIVE" ||
      isCohortEnded(
        e.startDate,
        e.endDate,
        e.dayCount,
        locType,
        days
      );
    const isUpcoming =
      !isCompleted && isCohortUpcoming(e.startDate || fullProg?.startDate, locType);
    const resolvedLiveDay =
      liveDay ? overlayDay(liveDay) : null;
    const liveEval =
      !isCompleted && !isUpcoming && resolvedLiveDay
        ? evaluateDayTaskState(resolvedLiveDay)
        : null;
    const todayTotalTasksCount =
      liveEval && resolvedLiveDay ? 1 + (resolvedLiveDay.customTasks?.length ?? 0) : 0;
    const todayCompletedTasksCount =
      liveEval && resolvedLiveDay
        ? (liveEval.initialDone[1] ? 1 : 0) +
          (resolvedLiveDay.customTasks ?? []).filter((ct) => Boolean(ct.submission)).length
        : 0;
    const pendingTasksCount = Math.max(0, todayTotalTasksCount - todayCompletedTasksCount);
    return {
      programId: e.programId,
      title: e.title,
      batchNumber: e.batchNumber ?? fullProg?.batchNumber ?? null,
      coachName: e.coachName || fullProg?.coachName || "",
      organizationName: e.organizationName || fullProg?.organizationName || null,
      organizationLogo: e.organizationLogo || fullProg?.organizationLogo || null,
      coverImage: fullProg?.coverImage || e.coverImage || null,
      dayCount: e.dayCount,
      startDate: e.startDate,
      endDate: e.endDate,
      locationType: e.locationType || fullProg?.locationType,
      category: fullProg?.category || null,
      city: e.city || fullProg?.city || null,
      isUpcoming,
      isCompleted,
      completedDays,
      totalDays,
      currentDayNumber,
      dailyCommitment: fullProg?.dailyCommitment || "15–20 Mins / Day",
      todayDayType: !isCompleted && !isUpcoming && liveDay ? liveDay.dayType : null,
      todayCoreTaskDone: Boolean(liveEval?.initialDone[1]),
      tomorrowDayType:
        !isCompleted && !isUpcoming && liveIdx >= 0 ? (days[liveIdx + 1]?.dayType ?? null) : null,
      pendingTasksCount,
      todayTotalTasksCount,
      todayCompletedTasksCount,
    };
  });
  const overviewEnrollment =
    allJoinedEnrollments.find((e) => e.programId === selectedProgId) ||
    activeEnrollments[0] ||
    allActiveEnrollments[0] ||
    allJoinedEnrollments[0] ||
    null;
  const overviewPlan = overviewEnrollment
    ? dailyPlans.find((p) => p.programId === overviewEnrollment.programId) ?? null
    : null;

  const isFullBleedFirstPage = activeTab === "all_plan" && exploreView === "intro";

  const openProfileFromHeader = () => {
    setActiveTab("profile");
    setProfileViewMode("menu");
    setProfileTargetSection(null);
    window.scrollTo({ top: 0 });
  };

  const profileMenuActions: HeaderProfileMenuActions = {
    onEditProfile: () => {
      setActiveTab("profile");
      setProfileViewMode("menu");
      setProfileTargetSection({ view: "basic", nonce: Date.now() });
      window.scrollTo({ top: 0 });
    },
    onShareProgress: () => {
      setActiveTab("profile");
      setProfileViewMode("menu");
      setProfileTargetSection({ view: "share_progress", nonce: Date.now() });
      window.scrollTo({ top: 0 });
    },
    onAddAccount: handleAddAccount,
    onLogout: handleSignOut,
  };

  return (
    <div className="member-dashboard-unboxed min-h-screen flex flex-col relative overflow-x-clip font-sans bg-[#FAFAFA] text-zinc-900 transition-colors duration-200">
      {/* Per-tab header: Home and My Program Detail render MyPlanHeader; other tabs render their own */}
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
          onSelect={(id) => {
            setSelectedProgId(id);
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onBackToIntro={() => {
            if (activeTab === "my_programs") {
              setAutoOpenTaskNonce(0);
              setMyProgramsView("list");
            } else {
              setMyPlanView("intro");
            }
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onBackToIndex={() => {
            if (activeTab === "my_programs") {
              setAutoOpenTaskNonce(0);
              setMyProgramsView("list");
            } else {
              setMyPlanView(lastMyPlanPage);
            }
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onExplore={() => {
            setExploreView("catalog");
            setActiveTab("all_plan");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onOpenProfile={openProfileFromHeader}
          profileMenuActions={profileMenuActions}
        />
      )}

      {/* Bottom Navigation: active index tab displays Icon + Label; subtle spinner only while loading */}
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
                  onClick={() => {
                    if (alreadyOnIndex) {
                      setIsOverHero(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                      triggerTabButtonReload(key);
                      return;
                    }

                    setActiveTab(key);
                    if (key === "my_plan") {
                      setMyPlanView("intro");
                    } else if (key === "all_plan") {
                      setExploreView("intro");
                    } else if (key === "my_programs") {
                      setAutoOpenTaskNonce(0);
                      setMyProgramsView("list");
                    } else if (key === "profile") {
                      setProfileViewMode("menu");
                      setProfileResetNonce((n) => n + 1);
                    }
                    setIsOverHero(true);
                    window.scrollTo({ top: 0 });
                  }}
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

      {/* Main Content Area with safe-area spacing below seamless top header and above bottom dock */}
      <main
        style={{
          paddingTop: isFullBleedFirstPage
            ? "0px"
            : "calc(4.5rem + env(safe-area-inset-top))",
          paddingBottom: isFullBleedFirstPage
            ? "0px"
            : "calc(3.5rem + env(safe-area-inset-bottom, 0px))",
        }}
        className="max-w-5xl mx-auto px-4 sm:px-8 flex-1 w-full flex flex-col"
      >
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

        <div className={activeTab === "my_plan" ? "flex-1 flex flex-col" : "hidden"} hidden={activeTab !== "my_plan"}>
          {showHomeHub ? (
            <MyPlanOverview
              isStandalone
              isHomeLoading={isHomeLoading}
              isSubscribed={resolvedTrackingAccess.canWriteDailyLogs}
              trackingAccess={resolvedTrackingAccess}
              trackingPassPlans={trackingPassPlans}
              onSelectTrackingPass={handleOpenTrackingPassCheckout}
              checkoutLoadingPlanId={passCheckoutLoadingId}
              enrolledPrograms={myPlanIndexItems}
              onOpenProfile={openProfileFromHeader}
              onOpenMyPrograms={() => {
                setAutoOpenTaskNonce(0);
                setMyProgramsView("list");
                setActiveTab("my_programs");
                setIsOverHero(true);
                window.scrollTo({ top: 0 });
              }}
              onOpenProgram={(programId) => {
                setSelectedProgId(programId);
                setAutoOpenTaskNonce(0);
                setMyProgramsView("detail");
                setActiveTab("my_programs");
                setIsOverHero(true);
                window.scrollTo({ top: 0 });
              }}
              onOpenProgramTask={(programId) => {
                setSelectedProgId(programId);
                setAutoOpenTaskNonce(Date.now());
                setMyProgramsView("detail");
                setActiveTab("my_programs");
                setIsOverHero(true);
                window.scrollTo({ top: 0 });
              }}
              program={null}
              plan={null}
              day={standaloneTodayDay}
              homeSelectedDateKey={selectedHomeDateKey}
              todayDateKey={todayWibDateKey}
              onSelectHomeDate={handleSelectHomeDate}
              onOpenMetricsSubtab={handleOpenHomeMetricsSubtab}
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
              onExplore={() => {
                setExploreView("catalog");
                setActiveTab("all_plan");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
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
              onOpenGrowthAnalytics={() => setShowGrowthAnalytics(true)}
            />
          ) : allActiveEnrollments.length === 0 ? (
            <MyPlanNoPlanPage
              onExplore={() => {
                setExploreView("catalog");
                setActiveTab("all_plan");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              trackingPassPlans={trackingPassPlans}
              onSelectTrackingPass={handleOpenTrackingPassCheckout}
              checkoutLoadingPlanId={passCheckoutLoadingId}
            />
          ) : (
            <MyPlanOverview
              globalMonthlyDays={standaloneDays}
              autoOpenTaskNonce={autoOpenTaskNonce}
              onBackToHome={() => {
                setAutoOpenTaskNonce(0);
                setMyPlanView("intro");
                setIsOverHero(true);
                window.scrollTo({ top: 0 });
              }}
              program={
                overviewEnrollment && currentProgram
                  ? {
                      id: currentProgram.id,
                      title: currentProgram.title,
                      batchNumber: currentProgram.batchNumber ?? overviewEnrollment.batchNumber ?? null,
                      coachName: currentProgram.coachName,
                      coachTitle: currentProgram.coachTitle,
                      organizationName: currentProgram.organizationName,
                      organizationLogo: currentProgram.organizationLogo,
                      category: currentProgram.category,
                      difficultyLevel: currentProgram.difficultyLevel,
                      description: currentProgram.description,
                      locationType: currentProgram.locationType,
                      city: currentProgram.city,
                      venueAddress: currentProgram.venueAddress,
                      equipment: currentProgram.equipment,
                      durationDays: currentProgram.durationDays,
                      coverImage: currentProgram.coverImage || overviewEnrollment.coverImage || null,
                      introVideoUrl: currentProgram.introVideoUrl || null,
                      startDate: overviewEnrollment.startDate,
                      endDate: overviewEnrollment.endDate,
                      communityLink: overviewEnrollment.communityLink,
                      scientificReferences: currentProgram.scientificReferences || [],
                      totalDays: currentProgram.days.length || currentProgram.durationDays || 0,
                      isCompleted: isCohortEnded(
                        overviewEnrollment.startDate,
                        overviewEnrollment.endDate,
                        overviewEnrollment.dayCount,
                        overviewEnrollment.locationType || currentProgram.locationType,
                        currentProgram.days
                      ),
                      isUpcoming:
                        !isCohortEnded(
                          overviewEnrollment.startDate,
                          overviewEnrollment.endDate,
                          overviewEnrollment.dayCount,
                          overviewEnrollment.locationType || currentProgram.locationType,
                          currentProgram.days
                        ) &&
                        isCohortUpcoming(
                          overviewEnrollment.startDate || currentProgram.startDate,
                          overviewEnrollment.locationType || currentProgram.locationType
                        ),
                      targetState: currentProgram.targetState || null,
                      methodology: currentProgram.methodology || null,
                      expectedBenefits: currentProgram.expectedBenefits || [],
                      programGuidelines: currentProgram.programGuidelines || [],
                      dailyCommitment: currentProgram.dailyCommitment || null,
                    }
                  : null
              }
              plan={overviewPlan}
              day={liveDay}
              stats={{
                completed: completedDaysCount,
                skipped: skippedDaysCount,
                remaining:
                  currentProgram?.days.filter((d) => !d.isPast2359 && !d.userProgress?.isCompleted)
                    .length || 0,
                segments: (currentProgram?.days || []).map((d) =>
                  d.userProgress?.isCompleted
                    ? ("done" as const)
                    : d.isCalendarUnlocked && !d.isPast2359
                      ? ("today" as const)
                      : d.isPast2359
                        ? ("skipped" as const)
                        : ("upcoming" as const)
                ),
              }}
              onOpenDetails={() => {
                const prog = overviewEnrollment?.programId
                  ? programById.get(overviewEnrollment.programId)
                  : undefined;
                if (prog) setDetailedProgram(prog);
              }}
              onSaveWorkoutNotes={handleSaveWorkoutNotes}
              historyDays={historyDays}
              allProgramDays={(currentProgram?.days || []).map(overlayDay)}
              checklist={currentDay ? dayChecklists[currentDay.id] : undefined}
              onSelectWorkout={handleSelectWorkout}
              onOpenVideo={handleOpenVideo}
              onExplore={() => {
                setExploreView("catalog");
                setActiveTab("all_plan");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onViewHistory={() => {
                setActiveTab("profile");
                setProfileViewMode("menu");
                setProfileTargetSection({ view: "inbox_history", nonce: Date.now() });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onToggleCheck={handleToggleChecklist}
              onSyncChecklist={handleSyncChecklist}
              onSaveSleep={handleSaveSleep}
              onSaveMeal={handleSaveMeal}
              onSaveWater={(waterMl, dayId, urineColor) => handleSaveWater(waterMl, dayId, undefined, urineColor)}
              onSaveSteps={handleSaveSteps}
              onLogSelfBodyWeight={handleLogSelfBodyWeight}
              onAddExtraWorkout={handleAddExtraWorkout}
              onUpdateExtraWorkout={handleUpdateExtraWorkout}
              onDeleteExtraWorkout={handleDeleteExtraWorkout}
              overlappingTrainingCount={overlappingTrainingCount}
              onSaveReflection={handleSaveReflection}
              onSaveAttendance={handleSaveEventFeedback}
              onCompleteDay={handleCompleteProgramDay}
              bodyMetricLogs={bodyMetricLogs}
              userName={user.fullName}
              userAvatarUrl={user.avatarUrl}
              userEmail={user.email}
              userGender={user.gender}
              userAge={user.age}
              streakDays={streakStats.streakDays}
              graceDaysRemaining={streakStats.graceDaysRemaining}
              onOpenGrowthAnalytics={() => setShowGrowthAnalytics(true)}
              plans={planOptions}
              selectedProgramId={overviewEnrollment?.programId ?? ""}
              onViewAllPrograms={() => {
                setLastMyPlanPage("all");
                setMyPlanView("all");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onSelectPlan={(id) => {
                setSelectedProgId(id);
                setIsOverHero(true);
                window.scrollTo({ top: 0 });
              }}
              onCustomTaskSubmitted={(dayId, customTaskId, submission, dayCompleted) => {
                setCustomSubmissionsByTaskId((prev) => ({
                  ...prev,
                  [customTaskId]: submission,
                }));
                if (typeof dayCompleted === "boolean") {
                  setDayCompletedOverride((prev) => ({
                    ...prev,
                    [dayId]: dayCompleted,
                  }));
                }
                const metrics = extractBodyMetricsFromValues(submission.values);
                if (metrics && currentProgram) {
                  setBodyMetricLogs((prev) => {
                    const idx = prev.findIndex(
                      (m) => m.programDayId === dayId && m.source === "CUSTOM_TASK"
                    );
                    const nextPoint: BodyMetricPoint = {
                      id: idx >= 0 ? prev[idx].id : `local-${dayId}`,
                      programId: currentProgram.id,
                      programDayId: dayId,
                      source: "CUSTOM_TASK",
                      weightKg: metrics.weightKg ?? null,
                      heightCm: metrics.heightCm ?? null,
                      waistCm: metrics.waistCm ?? null,
                      chestCm: metrics.chestCm ?? null,
                      hipsCm: metrics.hipsCm ?? null,
                      bodyFatPct: metrics.bodyFatPct ?? null,
                      restingHr: metrics.restingHr ?? null,
                      notes: metrics.notes ?? null,
                      recordedAt: submission.updatedAt || new Date().toISOString(),
                    };
                    if (idx >= 0) {
                      return prev.map((m, i) => (i === idx ? nextPoint : m));
                    }
                    return [...prev, nextPoint];
                  });
                }
              }}
            />
          )}
        </div>

        {/* TAB 2: EXPLORE PLAN (kept alive once visited) */}
        {(visitedTabs.all_plan || activeTab === "all_plan") && (
          <div className={activeTab === "all_plan" ? "flex-1 flex flex-col" : "hidden"} hidden={activeTab !== "all_plan"}>
            <TabSafeBoundary tabName="Explore">
              <ExplorePlanTab
              headerVisible={isHeaderVisible}
              isActive={activeTab === "all_plan"}
              refreshSignal={exploreRefreshSignal}
              viewMode={exploreView}
              onChangeViewMode={setExploreView}
              registeringId={enrollingId}
              profileAvatarUrl={user.avatarUrl}
              profileName={user.fullName}
              profileEmail={user.email}
              onOpenProfile={openProfileFromHeader}
              profileMenuActions={profileMenuActions}
              onRegister={(id) => handleOpenQrisCheckout(id)}
              onViewDetails={openProgramDetailById}
              onOpenPlan={(id) => {
                setSelectedProgId(id);
                setAutoOpenTaskNonce(0);
                setMyProgramsView("detail");
                setActiveTab("my_programs");
                setIsOverHero(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              />
            </TabSafeBoundary>
          </div>
        )}

        {/* TAB 3: MY PROGRAM (List & Program Detail) */}
        {(visitedTabs.my_programs || activeTab === "my_programs") && (
          <div className={activeTab === "my_programs" ? "flex-1 flex flex-col" : "hidden"} hidden={activeTab !== "my_programs"}>
            {myProgramsView === "list" ? (
              <MyProgramsTab
                headerVisible={isHeaderVisible}
                isLoading={isProgramsLoading}
                enrolledPrograms={myPlanIndexItems}
                profileAvatarUrl={user.avatarUrl}
                profileName={user.fullName}
                profileEmail={user.email}
                onOpenProfile={openProfileFromHeader}
                profileMenuActions={profileMenuActions}
                onExplore={() => {
                  setExploreView("catalog");
                  setActiveTab("all_plan");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onOpenProgram={(programId) => {
                  setSelectedProgId(programId);
                  setAutoOpenTaskNonce(0);
                  setMyProgramsView("detail");
                  setIsOverHero(true);
                  window.scrollTo({ top: 0 });
                }}
                onOpenProgramTask={(programId) => {
                  setSelectedProgId(programId);
                  setAutoOpenTaskNonce(Date.now());
                  setMyProgramsView("detail");
                  setIsOverHero(true);
                  window.scrollTo({ top: 0 });
                }}
              />
            ) : allJoinedEnrollments.length === 0 ? (
              <MyPlanNoPlanPage
                onExplore={() => {
                  setExploreView("catalog");
                  setActiveTab("all_plan");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                trackingPassPlans={trackingPassPlans}
                onSelectTrackingPass={handleOpenTrackingPassCheckout}
                checkoutLoadingPlanId={passCheckoutLoadingId}
              />
            ) : (
              <MyPlanOverview
                globalMonthlyDays={standaloneDays}
                autoOpenTaskNonce={autoOpenTaskNonce}
                onBackToHome={() => {
                  setAutoOpenTaskNonce(0);
                  setMyProgramsView("list");
                  setIsOverHero(true);
                  window.scrollTo({ top: 0 });
                }}
                program={
                  overviewEnrollment && currentProgram
                    ? {
                        id: currentProgram.id,
                        title: currentProgram.title,
                        batchNumber: currentProgram.batchNumber ?? overviewEnrollment.batchNumber ?? null,
                        coachName: currentProgram.coachName,
                        coachTitle: currentProgram.coachTitle,
                        organizationName: currentProgram.organizationName,
                        organizationLogo: currentProgram.organizationLogo,
                        category: currentProgram.category,
                        difficultyLevel: currentProgram.difficultyLevel,
                        description: currentProgram.description,
                        locationType: currentProgram.locationType,
                        city: currentProgram.city,
                        venueAddress: currentProgram.venueAddress,
                        equipment: currentProgram.equipment,
                        durationDays: currentProgram.durationDays,
                        coverImage: currentProgram.coverImage || overviewEnrollment.coverImage || null,
                        introVideoUrl: currentProgram.introVideoUrl || null,
                        startDate: overviewEnrollment.startDate,
                        endDate: overviewEnrollment.endDate,
                        communityLink: overviewEnrollment.communityLink,
                        scientificReferences: currentProgram.scientificReferences || [],
                        totalDays: currentProgram.days.length || currentProgram.durationDays || 0,
                        isCompleted:
                          overviewEnrollment.status !== "ACTIVE" ||
                          isCohortEnded(
                            overviewEnrollment.startDate,
                            overviewEnrollment.endDate,
                            overviewEnrollment.dayCount,
                            overviewEnrollment.locationType || currentProgram.locationType,
                            currentProgram.days
                          ),
                        isUpcoming:
                          !isCohortEnded(
                            overviewEnrollment.startDate,
                            overviewEnrollment.endDate,
                            overviewEnrollment.dayCount,
                            overviewEnrollment.locationType || currentProgram.locationType,
                            currentProgram.days
                          ) &&
                          isCohortUpcoming(
                            overviewEnrollment.startDate || currentProgram.startDate,
                            overviewEnrollment.locationType || currentProgram.locationType
                          ),
                        targetState: currentProgram.targetState || null,
                        methodology: currentProgram.methodology || null,
                        expectedBenefits: currentProgram.expectedBenefits || [],
                        programGuidelines: currentProgram.programGuidelines || [],
                        dailyCommitment: currentProgram.dailyCommitment || null,
                      }
                    : null
                }
                plan={overviewPlan}
                day={liveDay}
                stats={{
                  completed: completedDaysCount,
                  skipped: skippedDaysCount,
                  remaining:
                    currentProgram?.days.filter((d) => !d.isPast2359 && !d.userProgress?.isCompleted)
                      .length || 0,
                  segments: (currentProgram?.days || []).map((d) =>
                    d.userProgress?.isCompleted
                      ? ("done" as const)
                      : d.isCalendarUnlocked && !d.isPast2359
                        ? ("today" as const)
                        : d.isPast2359
                          ? ("skipped" as const)
                          : ("upcoming" as const)
                  ),
                }}
                onOpenDetails={() => {
                  const prog = overviewEnrollment?.programId
                    ? programById.get(overviewEnrollment.programId)
                    : undefined;
                  if (prog) setDetailedProgram(prog);
                }}
                onSaveWorkoutNotes={handleSaveWorkoutNotes}
                historyDays={historyDays}
                allProgramDays={(currentProgram?.days || []).map(overlayDay)}
                checklist={currentDay ? dayChecklists[currentDay.id] : undefined}
                onSelectWorkout={handleSelectWorkout}
                onOpenVideo={handleOpenVideo}
                onExplore={() => {
                  setExploreView("catalog");
                  setActiveTab("all_plan");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onViewHistory={() => {
                  setActiveTab("profile");
                  setProfileViewMode("menu");
                  setProfileTargetSection({ view: "inbox_history", nonce: Date.now() });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onToggleCheck={handleToggleChecklist}
                onSyncChecklist={handleSyncChecklist}
                onSaveSleep={handleSaveSleep}
                onSaveMeal={handleSaveMeal}
                onSaveWater={(waterMl, dayId, urineColor) =>
                  handleSaveWater(waterMl, dayId, undefined, urineColor)
                }
                onSaveSteps={handleSaveSteps}
                onLogSelfBodyWeight={handleLogSelfBodyWeight}
                onAddExtraWorkout={handleAddExtraWorkout}
                onUpdateExtraWorkout={handleUpdateExtraWorkout}
                onDeleteExtraWorkout={handleDeleteExtraWorkout}
                overlappingTrainingCount={overlappingTrainingCount}
                onSaveReflection={handleSaveReflection}
                onSaveAttendance={handleSaveEventFeedback}
                onCompleteDay={handleCompleteProgramDay}
                bodyMetricLogs={bodyMetricLogs}
                userName={user.fullName}
                userAvatarUrl={user.avatarUrl}
                userEmail={user.email}
                userGender={user.gender}
                userAge={user.age}
                onOpenGrowthAnalytics={() => setShowGrowthAnalytics(true)}
                plans={planOptions}
                selectedProgramId={overviewEnrollment?.programId ?? ""}
                onViewAllPrograms={() => {
                  setMyProgramsView("list");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onSelectPlan={(id) => {
                  setSelectedProgId(id);
                  setIsOverHero(true);
                  window.scrollTo({ top: 0 });
                }}
                onCustomTaskSubmitted={(dayId, customTaskId, submission, dayCompleted) => {
                  setCustomSubmissionsByTaskId((prev) => ({
                    ...prev,
                    [customTaskId]: submission,
                  }));
                  if (typeof dayCompleted === "boolean") {
                    setDayCompletedOverride((prev) => ({
                      ...prev,
                      [dayId]: dayCompleted,
                    }));
                  }
                  const metrics = extractBodyMetricsFromValues(submission.values);
                  if (metrics && currentProgram) {
                    setBodyMetricLogs((prev) => {
                      const idx = prev.findIndex(
                        (m) => m.programDayId === dayId && m.source === "CUSTOM_TASK"
                      );
                      const nextPoint: BodyMetricPoint = {
                        id: idx >= 0 ? prev[idx].id : `local-${dayId}`,
                        programId: currentProgram.id,
                        programDayId: dayId,
                        source: "CUSTOM_TASK",
                        weightKg: metrics.weightKg ?? null,
                        heightCm: metrics.heightCm ?? null,
                        waistCm: metrics.waistCm ?? null,
                        chestCm: metrics.chestCm ?? null,
                        hipsCm: metrics.hipsCm ?? null,
                        bodyFatPct: metrics.bodyFatPct ?? null,
                        restingHr: metrics.restingHr ?? null,
                        notes: metrics.notes ?? null,
                        recordedAt: submission.updatedAt || new Date().toISOString(),
                      };
                      if (idx >= 0) {
                        return prev.map((m, i) => (i === idx ? nextPoint : m));
                      }
                      return [...prev, nextPoint];
                    });
                  }
                }}
              />
            )}
          </div>
        )}

        {/* TAB 4: PROFILE & SETTINGS (kept alive once visited) */}
        {(visitedTabs.profile || activeTab === "profile") && (
          <div className={activeTab === "profile" ? "flex-1 flex flex-col" : "hidden"} hidden={activeTab !== "profile"}>
            <ProfileTab
              user={user}
              headerVisible={isHeaderVisible}
              viewMode={profileViewMode}
              onChangeViewMode={setProfileViewMode}
              resetNonce={profileResetNonce}
              onSubViewChange={setProfileSubViewActive}
              targetSection={profileTargetSection}
              profileMenuActions={profileMenuActions}
              onLogout={handleSignOut}
              onDeleteAccount={() => setDeleteModalOpen(true)}
            />
          </div>
        )}
      </main>

      {/* First-Time App Walkthrough Tutorial */}
      {showFirstTimeTour && (
        <FirstTimeAppTour
          isOpen={showFirstTimeTour}
          userName={user.fullName}
          onFinish={handleFinishFirstTimeTour}
        />
      )}

      {/* Delete Account Modal */}
      {deleteModalOpen && (
        <DeleteAccountModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onDeleted={() => router.push("/?deleted=true")}
        />
      )}

      {qrisInvoice && (
        <QrisCheckoutModal
          isOpen={!!qrisInvoice}
          invoice={qrisInvoice}
          onClose={() => setQrisInvoice(null)}
          onSuccess={(targetId) => {
            const wasTrackingPass = qrisInvoice?.itemType === "TRACKING_PASS";
            setQrisInvoice(null);
            if (wasTrackingPass) {
              setMyPlanView("intro");
              setActiveTab("my_plan");
              setActionNotice(
                { type: "success", text: "Tracking Pass unlocked! You can now log daily biomarkers." },
                4000
              );
            } else {
              setSelectedProgId(targetId);
              setAutoOpenTaskNonce(0);
              setMyProgramsView("detail");
              setActiveTab("my_programs");
            }
            router.refresh();
          }}
          programLocationType={
            qrisInvoice?.itemType !== "TRACKING_PASS" && qrisInvoice?.programId
              ? programById.get(qrisInvoice.programId)?.locationType
              : undefined
          }
          programVenue={
            qrisInvoice?.itemType !== "TRACKING_PASS" && qrisInvoice?.programId
              ? programById.get(qrisInvoice.programId)?.venueAddress
              : undefined
          }
          programTerms={
            qrisInvoice?.itemType === "TRACKING_PASS"
              ? (() => {
                  const plan = trackingPassPlans.find((p) => p.id === qrisInvoice.programId);
                  return plan?.customTerms
                    ? plan.customTerms
                        .split(/\r?\n/)
                        .map((l) => l.trim())
                        .filter(Boolean)
                    : undefined;
                })()
              : qrisInvoice?.programId
                ? programById.get(qrisInvoice.programId)?.termsList
                : undefined
          }
        />
      )}

      {/* 1-Year Longitudinal Growth Analytics Drawer */}
      {showGrowthAnalytics && (
        <GrowthAnalyticsView
          isOpen={showGrowthAnalytics}
          onClose={() => setShowGrowthAnalytics(false)}
          trackingAccess={resolvedTrackingAccess}
          onOpenRenewal={() => {
            setMyPlanView("intro");
            setActiveTab("my_plan");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {detailedProgram && (
        <ProgramDetailView
          program={detailedProgram}
          hideHeaderAction={activeTab === "all_plan"}
          enrollmentStatus={(() => {
            const enrolled = myPrograms.find((e) => e.programId === detailedProgram.id);
            return enrolled?.status === "ACTIVE" || enrolled?.status === "PENDING" ? enrolled.status : null;
          })()}
          onClose={() => setDetailedProgram(null)}
          onOpenPlan={() => {
            setSelectedProgId(detailedProgram.id);
            setAutoOpenTaskNonce(0);
            setMyProgramsView("detail");
            setActiveTab("my_programs");
            setDetailedProgram(null);
            window.scrollTo({ top: 0 });
          }}
          onEnroll={() => {
            const progId = detailedProgram.id;
            setDetailedProgram(null);
            handleOpenQrisCheckout(progId);
          }}
        />
      )}
    </div>
  );
}
