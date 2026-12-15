"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { DailyLogDTO } from "@/wellness/services/daily-log";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import type { BodyMetricPoint } from "../tabs/BodyProgressWidget";
import { usePullToRefresh } from "../tabs/shared";
import type { EnrollmentItem, ProgramItem } from "../types";

export function useDashboardAsyncLoader({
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
  initialHomeLoaded = false,
}: {
  activeTab: "my_plan" | "all_plan" | "my_programs" | "profile";
  initialMyPrograms: EnrollmentItem[];
  initialAllPrograms: ProgramItem[];
  initialDailyPlans: ProgramDailyPlan[];
  initialBodyMetricLogs: BodyMetricPoint[];
  initialDailyLogs: DailyLogDTO[];
  initialLoggedDateKeys: string[];
  initialTrackingAccess?: TrackingAccessStatusDTO;
  initialTrackingPassPlans: TrackingPassPlanDTO[];
  initialAsyncLoad: boolean;
  initialHomeLoaded?: boolean;
}) {
  const router = useRouter();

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
  const [bodyMetricLogs, setBodyMetricLogs] = useState<BodyMetricPoint[]>(initialBodyMetricLogs);
  const [isHomeLoading, setIsHomeLoading] = useState<boolean>(
    initialAsyncLoad && !initialHomeLoaded
  );
  const [isProgramsLoading, setIsProgramsLoading] = useState<boolean>(initialAsyncLoad);
  const [dashboardReloadKey, setDashboardReloadKey] = useState<number>(initialAsyncLoad ? 1 : 0);
  const skipInitialHomeFetchRef = useRef<boolean>(
    Boolean(initialAsyncLoad && initialHomeLoaded)
  );
  const [extraProgramsById, setExtraProgramsById] = useState<Record<string, ProgramItem>>({});

  const [isTabRefreshing, setIsTabRefreshing] = useState(false);
  const [isPendingRefresh, startRefreshTransition] = useTransition();
  const [reloadingTabKey, setReloadingTabKey] = useState<
    "my_plan" | "all_plan" | "my_programs" | "profile" | null
  >(null);
  const [exploreRefreshSignal, setExploreRefreshSignal] = useState(0);
  const tabRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabButtonReloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [, setIsOverHero] = useState(true);
  const lastScrollYRef = useRef(0);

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
        const res = await fetch(`/api/programs/${encodeURIComponent(programId)}`);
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

  useEffect(() => {
    void import("../tabs/ProgramDetailView");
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

    const shouldSkipHomeFetch = skipInitialHomeFetchRef.current;
    skipInitialHomeFetchRef.current = false;

    if (!shouldSkipHomeFetch) {
      void loadHome();
    }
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

  return {
    myPrograms,
    allPrograms,
    dailyPlans,
    dailyLogs,
    loggedDateKeys,
    trackingAccessState,
    trackingPassPlans,
    bodyMetricLogs,
    setBodyMetricLogs,
    isHomeLoading,
    isProgramsLoading,
    programById,
    resolveProgramDetail,
    triggerDashboardRefresh,
    triggerTabButtonReload,
    isTabRefreshing,
    isPendingRefresh,
    reloadingTabKey,
    exploreRefreshSignal,
    dashboardPullDistance,
    isHeaderVisible,
    setIsOverHero,
  };
}
