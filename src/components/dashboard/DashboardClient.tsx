"use client";

import { useState, useEffect, useRef, useCallback, useMemo, useTransition } from "react";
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
import { formatWibDateKey } from "@/wellness/utils/timezone";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import type { BodyMetricPoint } from "./tabs/BodyProgressWidget";
import type { MyPlanSubView } from "./tabs/my-plan/MyPlanHeader";
import type { ExploreViewMode } from "./tabs/ExplorePlanTab";
import { usePullToRefresh, type HeaderProfileMenuActions } from "./tabs/shared";
import type { ProfileView } from "./tabs/profile/ProfileSectionForms";
import { useDashboardProgress } from "./useDashboardProgress";
import type {
  ActionNotice,
  EnrollmentItem,
  ProgramDayItem,
  ProgramItem,
  UserProfile,
} from "./types";
import {
  DashboardTabChunkSkeleton,
  TabSafeBoundary,
  findCurrentProgramDayIndex,
  isCohortEnded,
  type DashboardProps,
} from "./sections/dashboardUtils";
import { useDashboardMetricsData } from "./sections/useDashboardMetricsData";
import {
  DashboardMainNotices,
  DashboardTopHeaderAndDock,
} from "./sections/DashboardNavigation";
import { DashboardHomeSection } from "./sections/DashboardHomeSection";
import { DashboardProgramsSection } from "./sections/DashboardProgramsSection";
import { DashboardModalsSection } from "./sections/DashboardModalsSection";

export type { EnrollmentItem, ProgramDayItem, ProgramItem, UserProfile };

const ExplorePlanTab = dynamic(
  () => import("./tabs/ExplorePlanTab").then((m) => m.ExplorePlanTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);
const ProfileTab = dynamic(
  () => import("./tabs/ProfileTab").then((m) => m.ProfileTab),
  { loading: () => <DashboardTabChunkSkeleton /> }
);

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
  const searchParams = useSearchParams();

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
  const [bodyMetricLogs, setBodyMetricLogs] = useState<BodyMetricPoint[]>(initialBodyMetricLogs);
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

  // Always land on Home (my_plan) first on launch so users see their daily wellness hub immediately.
  const initialLandingTab: "my_plan" | "all_plan" = "my_plan";
  const [activeTab, setActiveTab] = useState<"my_plan" | "all_plan" | "my_programs" | "profile">(
    initialLandingTab
  );
  const [myPlanView, setMyPlanView] = useState<MyPlanSubView>("intro");
  const [myProgramsView, setMyProgramsView] = useState<"list" | "detail">("list");
  const [lastMyPlanPage, setLastMyPlanPage] = useState<
    "intro" | "all" | "ongoing" | "upcoming" | "done"
  >("intro");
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
  const selectTab = useCallback((nextTab: "my_plan" | "all_plan" | "my_programs" | "profile") => {
    setActiveTab(nextTab);
    setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
  }, []);
  const [showGrowthAnalytics, setShowGrowthAnalytics] = useState(false);
  const [passCheckoutLoadingId, setPassCheckoutLoadingId] = useState<string | null>(null);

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

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [, setIsOverHero] = useState(true);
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

  const myEnrolledPrograms = useMemo(() => {
    const ids = new Set(myPrograms.map((e) => e.programId));
    return allPrograms.filter((p) => ids.has(p.id));
  }, [myPrograms, allPrograms]);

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

  const ongoingOrUpcomingEnrollment = useMemo(
    () =>
      allActiveEnrollments.find((e) => {
        const fullProg = programById.get(e.programId);
        return !isCohortEnded(
          e.startDate,
          e.endDate,
          e.dayCount,
          e.locationType || fullProg?.locationType,
          fullProg?.days
        );
      }),
    [allActiveEnrollments, programById]
  );

  const defaultProgramId =
    ongoingOrUpcomingEnrollment?.programId || allActiveEnrollments[0]?.programId || "";
  const [selectedProgIdState, setSelectedProgIdState] = useState<string>(defaultProgramId);
  const selectedProgId = selectedProgIdState || defaultProgramId;

  const [autoOpenTaskNonce, setAutoOpenTaskNonce] = useState<number>(0);
  const [actionNotice, setActionNoticeState] = useState<ActionNotice | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setActionNotice = useCallback(
    (next: ActionNotice | null, autoDismissMs?: number) => {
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
      if (prog) setDetailedProgram(prog);
      else {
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
          setActionNotice({ type: "success", text: `${res.data.planName} activated!` }, 4000);
          triggerDashboardRefresh(false);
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
    const created = res.data;
    setBodyMetricLogs((prev) => [
      ...prev,
      {
        id: created.id,
        programId: null,
        programDayId: null,
        source: "SELF_LOG",
        weightKg: created.weightKg,
        heightCm: created.heightCm,
        waistCm: created.waistCm,
        chestCm: null,
        hipsCm: null,
        bodyFatPct: created.bodyFatPct,
        restingHr: null,
        notes: null,
        recordedAt: created.recordedAt,
      },
    ]);
    setActionNotice(
      {
        type: "success",
        text:
          waistCm && waistCm > 0
            ? `Saved ${weightKg.toFixed(1)} kg · Waist ${waistCm.toFixed(1)} cm`
            : `Saved ${weightKg.toFixed(1)} kg`,
      },
      3000
    );
    return true;
  };

  const handleOpenQrisCheckout = async (
    programId: string,
    attendanceMode?: "IN_PERSON" | "VIRTUAL"
  ) => {
    const existing = myPrograms.find(
      (e) => e.programId === programId && e.status === "PENDING" && e.qrStringOrUrl
    );
    if (existing) {
      setQrisInvoice({
        id: existing.enrollmentId,
        programId: existing.programId,
        programTitle: existing.title,
        price: existing.price,
        status: existing.status,
        paymentReference: existing.paymentReference,
        qrStringOrUrl: existing.qrStringOrUrl,
        invoiceExpiresAt: existing.invoiceExpiresAt,
      });
      return;
    }

    setEnrollingId(programId);
    try {
      const res = await wellnessEnrollProgram(programId, attendanceMode);
      if (res.success && res.data) {
        if (res.data.status === "ACTIVE") {
          setActionNotice(
            { type: "success", text: `Enrolled in ${res.data.programTitle}!` },
            4000
          );
          setSelectedProgIdState(res.data.programId);
          setAutoOpenTaskNonce(0);
          setMyProgramsView("detail");
          selectTab("my_programs");
          triggerDashboardRefresh(false);
          return;
        }
        setQrisInvoice(res.data);
      } else {
        setActionNotice({ type: "error", text: res.message || "Enrollment failed." }, 4000);
      }
    } catch {
      setActionNotice({ type: "error", text: "Connection interrupted. Please try again." }, 4000);
    } finally {
      setEnrollingId(null);
    }
  };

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
      selectTab(targetTab === "notifications" ? "my_programs" : targetTab);
    }
  };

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
        // Retry next visible minute
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void tick();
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

  const activeEnrollments = useMemo(
    () =>
      allActiveEnrollments.filter((e) => {
        const fullProg = programById.get(e.programId);
        return !isCohortEnded(
          e.startDate,
          e.endDate,
          e.dayCount,
          e.locationType || fullProg?.locationType,
          fullProg?.days
        );
      }),
    [allActiveEnrollments, programById]
  );

  const todayWibDateKey = formatWibDateKey(new Date());

  const {
    selectedHomeDateKey,
    overlappingTrainingCount,
    standaloneDays,
    standaloneTodayDay,
    standaloneDaysWithSelected,
    handleSelectHomeDate,
    handleOpenHomeMetricsSubtab,
    extractStandaloneDateKey,
    streakStats,
    planOptions,
    myPlanIndexItems,
    overviewEnrollment,
  } = useDashboardMetricsData({
    todayWibDateKey,
    activeEnrollments,
    allActiveEnrollments,
    allJoinedEnrollments,
    myEnrolledPrograms,
    programById,
    selectedProgId,
    dailyLogsByDate,
    loggedDateKeys,
    overlayDay,
    ensureDateRangeLoaded,
  });

  const overviewPlan = overviewEnrollment
    ? dailyPlans.find((p) => p.programId === overviewEnrollment.programId) ?? null
    : null;
  const isFullBleedFirstPage = activeTab === "all_plan" && exploreView === "intro";

  const openProfileFromHeader = () => {
    selectTab("profile");
    setProfileViewMode("menu");
    setProfileTargetSection(null);
    window.scrollTo({ top: 0 });
  };

  const profileMenuActions: HeaderProfileMenuActions = {
    onEditProfile: () => {
      selectTab("profile");
      setProfileViewMode("menu");
      setProfileTargetSection({ view: "basic", nonce: Date.now() });
      window.scrollTo({ top: 0 });
    },
    onShareProgress: () => {
      selectTab("profile");
      setProfileViewMode("menu");
      setProfileTargetSection({ view: "share_progress", nonce: Date.now() });
      window.scrollTo({ top: 0 });
    },
    onAddAccount: handleAddAccount,
    onLogout: handleSignOut,
  };

  const liveDay = currentDay ? overlayDay(currentDay) : null;
  const historyDays = (currentProgram?.days || [])
    .filter((d, i) => i < todayIndex || d.isPast2359 || !!d.userProgress?.isCompleted)
    .map(overlayDay);

  const sharedProgramOverviewProps = {
    user,
    currentProgram,
    overviewEnrollment,
    overviewPlan,
    liveDay,
    currentDay,
    historyDays,
    standaloneDays,
    autoOpenTaskNonce,
    completedDaysCount,
    skippedDaysCount,
    dayChecklists,
    overlappingTrainingCount,
    bodyMetricLogs,
    setBodyMetricLogs,
    streakStats,
    planOptions,
    programById,
    overlayDay,
    setDayCompletedOverride,
    setCustomSubmissionsByTaskId,
    onBackToHome: () => {
      setAutoOpenTaskNonce(0);
      if (activeTab === "my_programs") {
        setMyProgramsView("list");
      } else {
        setMyPlanView("intro");
      }
      setIsOverHero(true);
      window.scrollTo({ top: 0 });
    },
    onOpenDetails: (prog: ProgramItem) => setDetailedProgram(prog),
    onViewAllPrograms: () => {
      if (activeTab === "my_programs") {
        setMyProgramsView("list");
      } else {
        setLastMyPlanPage("all");
        setMyPlanView("all");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onSelectPlan: (id: string) => {
      setSelectedProgIdState(id);
      setIsOverHero(true);
      window.scrollTo({ top: 0 });
    },
    onExplore: () => {
      setExploreView("catalog");
      selectTab("all_plan");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onViewHistory: () => {
      selectTab("profile");
      setProfileViewMode("menu");
      setProfileTargetSection({ view: "inbox_history", nonce: Date.now() });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onOpenGrowthAnalytics: () => setShowGrowthAnalytics(true),
    onToggleCheck: handleToggleChecklist,
    onSyncChecklist: handleSyncChecklist,
    onSelectWorkout: handleSelectWorkout,
    onOpenVideo: handleOpenVideo,
    onSaveWorkoutNotes: handleSaveWorkoutNotes,
    onSaveSleep: handleSaveSleep,
    onSaveMeal: handleSaveMeal,
    onSaveWater: handleSaveWater,
    onSaveSteps: handleSaveSteps,
    onLogSelfBodyWeight: handleLogSelfBodyWeight,
    onAddExtraWorkout: handleAddExtraWorkout,
    onUpdateExtraWorkout: handleUpdateExtraWorkout,
    onDeleteExtraWorkout: handleDeleteExtraWorkout,
    onSaveReflection: handleSaveReflection,
    onSaveAttendance: handleSaveEventFeedback,
    onCompleteDay: handleCompleteProgramDay,
  };

  return (
    <div className="member-dashboard-unboxed min-h-screen flex flex-col relative overflow-x-clip font-sans bg-[#FAFAFA] text-zinc-900 transition-colors duration-200">
      <DashboardTopHeaderAndDock
        user={user}
        activeTab={activeTab}
        myPlanView={myPlanView}
        lastMyPlanPage={lastMyPlanPage}
        myProgramsView={myProgramsView}
        exploreView={exploreView}
        profileSubViewActive={profileSubViewActive}
        isHeaderVisible={isHeaderVisible}
        reloadingTabKey={reloadingTabKey}
        isPendingRefresh={isPendingRefresh}
        allActiveEnrollments={allActiveEnrollments}
        planOptions={planOptions}
        overviewEnrollment={overviewEnrollment}
        profileMenuActions={profileMenuActions}
        onSelectProgram={(id) => {
          setSelectedProgIdState(id);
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
          selectTab("all_plan");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenProfile={openProfileFromHeader}
        onTabButtonClick={(key, alreadyOnIndex) => {
          if (alreadyOnIndex) {
            setIsOverHero(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
            triggerTabButtonReload(key);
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
          setIsOverHero(true);
          window.scrollTo({ top: 0 });
        }}
      />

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
        <DashboardMainNotices
          activeTab={activeTab}
          myProgramsView={myProgramsView}
          dashboardPullDistance={dashboardPullDistance}
          isTabRefreshing={isTabRefreshing}
          actionNotice={actionNotice}
        />

        {/* TAB 1: HOME */}
        <DashboardHomeSection
          isActive={activeTab === "my_plan"}
          showHomeHub={myPlanView === "intro"}
          isHomeLoading={isHomeLoading}
          resolvedTrackingAccess={resolvedTrackingAccess}
          trackingPassPlans={trackingPassPlans}
          onSelectTrackingPass={handleOpenTrackingPassCheckout}
          passCheckoutLoadingId={passCheckoutLoadingId}
          myPlanIndexItems={myPlanIndexItems}
          onOpenProfile={openProfileFromHeader}
          onOpenMyPrograms={() => {
            setAutoOpenTaskNonce(0);
            setMyProgramsView("list");
            selectTab("my_programs");
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onOpenProgram={(programId) => {
            setSelectedProgIdState(programId);
            setAutoOpenTaskNonce(0);
            setMyProgramsView("detail");
            selectTab("my_programs");
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onOpenProgramTask={(programId) => {
            setSelectedProgIdState(programId);
            setAutoOpenTaskNonce(Date.now());
            setMyProgramsView("detail");
            selectTab("my_programs");
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          standaloneTodayDay={standaloneTodayDay}
          selectedHomeDateKey={selectedHomeDateKey}
          todayWibDateKey={todayWibDateKey}
          onSelectHomeDate={handleSelectHomeDate}
          onOpenMetricsSubtab={handleOpenHomeMetricsSubtab}
          standaloneDays={standaloneDays}
          standaloneDaysWithSelected={standaloneDaysWithSelected}
          onExplore={() => {
            setExploreView("catalog");
            selectTab("all_plan");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          extractStandaloneDateKey={extractStandaloneDateKey}
          handleSaveSleep={handleSaveSleep}
          handleSaveMeal={handleSaveMeal}
          handleSaveWater={handleSaveWater}
          handleSaveSteps={handleSaveSteps}
          handleLogSelfBodyWeight={handleLogSelfBodyWeight}
          handleAddExtraWorkout={handleAddExtraWorkout}
          handleUpdateExtraWorkout={handleUpdateExtraWorkout}
          handleDeleteExtraWorkout={handleDeleteExtraWorkout}
          bodyMetricLogs={bodyMetricLogs}
          user={user}
          streakStats={streakStats}
          onOpenGrowthAnalytics={() => setShowGrowthAnalytics(true)}
          allActiveEnrollments={allActiveEnrollments}
          programOverviewProps={sharedProgramOverviewProps}
        />

        {/* TAB 2: EXPLORE */}
        {(visitedTabs.all_plan || activeTab === "all_plan") && (
          <div
            className={activeTab === "all_plan" ? "flex-1 flex flex-col" : "hidden"}
            hidden={activeTab !== "all_plan"}
          >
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
                  setSelectedProgIdState(id);
                  setAutoOpenTaskNonce(0);
                  setMyProgramsView("detail");
                  selectTab("my_programs");
                  setIsOverHero(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </TabSafeBoundary>
          </div>
        )}

        {/* TAB 3: MY PROGRAM */}
        <DashboardProgramsSection
          visitedOrActive={Boolean(visitedTabs.my_programs || activeTab === "my_programs")}
          isActive={activeTab === "my_programs"}
          myProgramsView={myProgramsView}
          isHeaderVisible={isHeaderVisible}
          isProgramsLoading={isProgramsLoading}
          myPlanIndexItems={myPlanIndexItems}
          user={user}
          onOpenProfile={openProfileFromHeader}
          profileMenuActions={profileMenuActions}
          onExplore={() => {
            setExploreView("catalog");
            selectTab("all_plan");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onOpenProgram={(programId) => {
            setSelectedProgIdState(programId);
            setAutoOpenTaskNonce(0);
            setMyProgramsView("detail");
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          onOpenProgramTask={(programId) => {
            setSelectedProgIdState(programId);
            setAutoOpenTaskNonce(Date.now());
            setMyProgramsView("detail");
            setIsOverHero(true);
            window.scrollTo({ top: 0 });
          }}
          allJoinedEnrollments={allJoinedEnrollments}
          trackingPassPlans={trackingPassPlans}
          onSelectTrackingPass={handleOpenTrackingPassCheckout}
          passCheckoutLoadingId={passCheckoutLoadingId}
          programOverviewProps={sharedProgramOverviewProps}
        />

        {/* TAB 4: PROFILE */}
        {(visitedTabs.profile || activeTab === "profile") && (
          <div
            className={activeTab === "profile" ? "flex-1 flex flex-col" : "hidden"}
            hidden={activeTab !== "profile"}
          >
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

      <DashboardModalsSection
        user={user}
        activeTab={activeTab}
        myPrograms={myPrograms}
        programById={programById}
        trackingPassPlans={trackingPassPlans}
        resolvedTrackingAccess={resolvedTrackingAccess}
        showFirstTimeTour={showFirstTimeTour}
        onFinishFirstTimeTour={handleFinishFirstTimeTour}
        deleteModalOpen={deleteModalOpen}
        onCloseDeleteModal={() => setDeleteModalOpen(false)}
        onAccountDeleted={() => router.push("/?deleted=true")}
        qrisInvoice={qrisInvoice}
        onCloseQrisInvoice={() => setQrisInvoice(null)}
        onQrisSuccess={(targetId, wasTrackingPass, notice) => {
          setQrisInvoice(null);
          if (wasTrackingPass) {
            setMyPlanView("intro");
            selectTab("my_plan");
            setActionNotice(notice, 4000);
          } else {
            setSelectedProgIdState(targetId);
            setAutoOpenTaskNonce(0);
            setMyProgramsView("detail");
            selectTab("my_programs");
          }
          triggerDashboardRefresh(false);
        }}
        showGrowthAnalytics={showGrowthAnalytics}
        onCloseGrowthAnalytics={() => setShowGrowthAnalytics(false)}
        onOpenRenewalHome={() => {
          setMyPlanView("intro");
          selectTab("my_plan");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        detailedProgram={detailedProgram}
        onCloseDetailedProgram={() => setDetailedProgram(null)}
        onOpenDetailedPlan={(programId) => {
          setSelectedProgIdState(programId);
          setAutoOpenTaskNonce(0);
          setMyProgramsView("detail");
          selectTab("my_programs");
          setDetailedProgram(null);
          window.scrollTo({ top: 0 });
        }}
        onEnrollDetailedProgram={(programId) => {
          setDetailedProgram(null);
          handleOpenQrisCheckout(programId);
        }}
      />
    </div>
  );
}
