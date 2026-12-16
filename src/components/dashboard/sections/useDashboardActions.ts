"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { QrisInvoiceData } from "@/components/checkout/QrisCheckoutModal";
import { wellnessEnrollProgram } from "@/wellness/actions/account";
import { wellnessSignOut } from "@/wellness/actions/auth";
import { wellnessLogSelfBodyMetric } from "@/wellness/actions/daily-log";
import { wellnessCreateTrackingPassCheckout } from "@/wellness/actions/tracking-pass";
import type { BodyMetricPoint } from "../tabs/BodyProgressWidget";
import type { ActionNotice, EnrollmentItem, ProgramItem } from "../types";

export function useDashboardActions({
  userId,
  myPrograms,
  allActiveEnrollments,
  hasInitialActivePlan,
  isProgramsLoading,
  programById,
  resolveProgramDetail,
  setBodyMetricLogs,
  triggerDashboardRefresh,
  selectTab,
  setSelectedProgId,
  setAutoOpenTaskNonce,
  setMyProgramsView,
}: {
  userId: string;
  myPrograms: EnrollmentItem[];
  allActiveEnrollments: EnrollmentItem[];
  hasInitialActivePlan: boolean;
  isProgramsLoading: boolean;
  programById: Map<string, ProgramItem>;
  resolveProgramDetail: (programId: string) => Promise<ProgramItem | null>;
  setBodyMetricLogs: Dispatch<SetStateAction<BodyMetricPoint[]>>;
  triggerDashboardRefresh: (includeExplore?: boolean) => void;
  selectTab: (nextTab: "my_plan" | "all_plan" | "my_programs" | "profile") => void;
  setSelectedProgId: Dispatch<SetStateAction<string>>;
  setAutoOpenTaskNonce: Dispatch<SetStateAction<number>>;
  setMyProgramsView: Dispatch<SetStateAction<"list" | "detail">>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [actionNotice, setActionNoticeState] = useState<ActionNotice | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [qrisInvoice, setQrisInvoice] = useState<QrisInvoiceData | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [passCheckoutLoadingId, setPassCheckoutLoadingId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [showFirstTimeTour, setShowFirstTimeTour] = useState(false);
  const [detailedProgram, setDetailedProgram] = useState<ProgramItem | null>(null);
  const [isProgramDetailLoading, setIsProgramDetailLoading] = useState(false);
  const detailRequestIdRef = useRef(0);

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

  const closeProgramDetail = useCallback(() => {
    detailRequestIdRef.current += 1;
    setIsProgramDetailLoading(false);
    setDetailedProgram(null);
  }, []);

  const openProgramDetailById = (programId: string) => {
    const cached = programById.get(programId);
    if (cached) {
      detailRequestIdRef.current += 1;
      setIsProgramDetailLoading(false);
      setDetailedProgram(cached);
      return;
    }
    const reqId = ++detailRequestIdRef.current;
    setDetailedProgram(null);
    setIsProgramDetailLoading(true);
    void resolveProgramDetail(programId).then((prog) => {
      if (detailRequestIdRef.current !== reqId) return;
      setIsProgramDetailLoading(false);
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
    waistCm?: number | null,
    heightCm?: number | null
  ): Promise<boolean> => {
    const res = await wellnessLogSelfBodyMetric({
      weightKg,
      waistCm: waistCm ?? undefined,
      heightCm: heightCm ?? undefined,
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
          heightCm && heightCm > 0
            ? `Saved ${weightKg.toFixed(1)} kg · ${Math.round(heightCm)} cm`
            : waistCm && waistCm > 0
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
  ): Promise<boolean> => {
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
      return true;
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
          setSelectedProgId(res.data.programId);
          setAutoOpenTaskNonce(0);
          setMyProgramsView("detail");
          selectTab("my_programs");
          triggerDashboardRefresh(false);
          return true;
        }
        setQrisInvoice(res.data);
        return true;
      } else {
        setActionNotice({ type: "error", text: res.message || "Enrollment failed." }, 4000);
        return false;
      }
    } catch {
      setActionNotice({ type: "error", text: "Connection interrupted. Please try again." }, 4000);
      return false;
    } finally {
      setEnrollingId(null);
    }
  };

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "unauthorized_admin") {
      setActionNotice(
        {
          type: "error",
          text: "Access denied: Admin privileges required to access the Admin Console.",
        },
        5000
      );
    }
    const enrollId = searchParams.get("enroll");
    if (enrollId) {
      void handleOpenQrisCheckout(enrollId);
    }
    const welcomeParam = searchParams.get("welcome");
    try {
      const tourKey = `zera_app_tour_v1:${userId}`;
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
      void import("../tabs/ExplorePlanTab");
      void import("../tabs/MyProgramsTab");
      void import("../tabs/ProfileTab");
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
      localStorage.setItem(`zera_app_tour_v1:${userId}`, "done");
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

  return {
    actionNotice,
    setActionNotice,
    qrisInvoice,
    setQrisInvoice,
    enrollingId,
    passCheckoutLoadingId,
    deleteModalOpen,
    setDeleteModalOpen,
    showFirstTimeTour,
    detailedProgram,
    isProgramDetailLoading,
    setDetailedProgram,
    closeProgramDetail,
    openProgramDetailById,
    handleSignOut,
    handleAddAccount,
    handleOpenTrackingPassCheckout,
    handleLogSelfBodyWeight,
    handleOpenQrisCheckout,
    handleFinishFirstTimeTour,
  };
}
