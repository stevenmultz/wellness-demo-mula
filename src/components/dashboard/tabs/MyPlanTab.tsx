"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { BRAND, buildConciergeWhatsAppUrl } from "@/wellness/brand";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Shield,
  Users,
  X,
} from "lucide-react";
import type { ProgramDailyPlan } from "@/wellness/utils/daily-tasks";
import type { ProgramDayCustomTaskDTO } from "@/wellness/utils/custom-tasks";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import { getWibCalendarDate, parseWibDateKey } from "@/wellness/utils/timezone";
import {
  computeMealAdherenceScore,
  computeSafeSleepMinutes,
  computeSleepScore,
  computeStepsScore,
  computeWaterScore,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { DailyCheckIn } from "./DailyCheckIn";
import type { BodyMetricPoint } from "./BodyProgressWidget";
import {
  EmptyState,
  type HeaderProfileMenuActions,
  getModalPortalRoot,
  safeHttpUrl,
} from "./shared";
import { BodyChatHero } from "./my-plan/BodyChatHero";
import { BodyAnatomyWidget } from "./my-plan/BodyAnatomyWidget";
import { MyPlanHeader, type MyPlanSubView } from "./my-plan/MyPlanHeader";
import {
  evaluateDayTaskState,
  type MyPlanIndexItem,
  type PlanDay,
  type PlanOption,
  type PlanProgramInfo,
  type PlanStats,
  type PlanTaskId,
} from "./my-plan/myPlanUtils";

const MyPlanNoPlanPage = dynamic(
  () => import("./my-plan/MyPlanNoPlanPage").then((m) => m.MyPlanNoPlanPage),
  { ssr: false }
);

const WellnessPerformanceCard = dynamic(
  () => import("./my-plan/WellnessPerformanceCard").then((m) => m.WellnessPerformanceCard),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3" role="status" aria-label="Loading metrics">
        <div className="h-28 skeleton-block" />
        <div className="h-28 skeleton-block" />
      </div>
    ),
  }
);
const ProgramReportPageView = dynamic(
  () => import("./my-plan/ProgramReportPageView").then((m) => m.ProgramReportPageView),
  { ssr: false }
);
const ProgramPreparationWidgets = dynamic(
  () => import("./my-plan/ProgramPreparationWidgets").then((m) => m.ProgramPreparationWidgets),
  { ssr: false }
);

export type {
  MyPlanIndexItem,
  MyPlanSubView,
  PlanDay,
  PlanOption,
  PlanProgramInfo,
  PlanStats,
  PlanTaskId,
};
export {
  evaluateDayTaskState,
  MyPlanHeader,
  MyPlanNoPlanPage,
};

export function MyPlanOverview({
  program,
  plan,
  day,
  checklist,
  historyDays,
  allProgramDays,
  onExplore,
  onViewHistory,
  onOpenDetails: _onOpenDetails,
  onToggleCheck,
  onSyncChecklist,
  onSelectWorkout,
  onOpenVideo,
  onSaveSleep,
  onSaveMeal,
  onSaveWater,
  onSaveSteps,
  onLogSelfBodyWeight,
  onAddExtraWorkout,
  onUpdateExtraWorkout,
  onDeleteExtraWorkout,
  overlappingTrainingCount,
  onSaveReflection,
  onSaveAttendance,
  onSaveWorkoutNotes,
  onCompleteDay,
  bodyMetricLogs = [],
  onCustomTaskSubmitted,
  userName,
  userAvatarUrl,
  userSubtitle,
  userEmail: _userEmail,
  userGender,
  userAge,
  streakDays = 0,
  graceDaysRemaining = 7,
  onOpenGrowthAnalytics,
  plans,
  selectedProgramId,
  onSelectPlan,
  onViewAllPrograms,
  isStandalone = false,
  isHomeLoading = false,
  isSubscribed = true,
  trackingAccess,
  trackingPassPlans = [],
  onSelectTrackingPass,
  checkoutLoadingPlanId,
  globalMonthlyDays,
  enrolledPrograms = [],
  onOpenProgram,
  onOpenProgramTask,
  onOpenMyPrograms,
  onOpenProfile,
  onBackToHome,
  autoOpenTaskNonce,
  homeSelectedDateKey,
  todayDateKey,
  onSelectHomeDate,
  onOpenMetricsSubtab,
}: {
  program: PlanProgramInfo | null;
  plan: ProgramDailyPlan | null;
  day: PlanDay | null;
  stats: PlanStats;
  checklist: string[] | undefined;
  onExplore: () => void;
  onViewHistory?: () => void;
  onViewAllPrograms?: () => void;
  onOpenDetails: () => void;
  historyDays: PlanDay[];
  allProgramDays?: PlanDay[];
  onToggleCheck: (task: string, dayId: string, isRepUpdate?: boolean) => Promise<void> | void;
  onSyncChecklist?: (tasks: string[], dayId: string) => Promise<boolean>;
  onSelectWorkout: (workout: string, dayId: string, resetChecklist?: boolean) => Promise<void | boolean>;
  onOpenVideo: (dayId: string) => Promise<void | boolean>;
  onSaveSleep: (bedtime: string, wakeTime: string, minutes: number, dayId: string, sleepFeeling?: string) => Promise<void | boolean>;
  onSaveMeal: (compliance: string, notes: string, dayId: string) => Promise<void | boolean>;
  onSaveWater: (
    waterMl: number,
    dayId: string,
    urineColor?: string | null
  ) => Promise<void | boolean>;
  onSaveSteps?: (stepsCount: number, dayId: string) => Promise<void | boolean>;
  onLogSelfBodyWeight?: (weightKg: number, waistCm?: number | null, heightCm?: number | null) => Promise<boolean>;
  onAddExtraWorkout?: (payload: {
    logDate: string;
    activityType: "run" |"strength" |"hiit" |"mobility" |"cycling" |"swim" |"custom";
    title: string;
    durationMinutes: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
  }) => Promise<void | boolean>;
  onUpdateExtraWorkout?: (payload: {
    id: string;
    logDate: string;
    title?: string;
    durationMinutes?: number;
    customKcal?: number | null;
    excludeFromNetBurn?: boolean;
    notes?: string | null;
  }) => Promise<void | boolean>;
  onDeleteExtraWorkout?: (id: string, logDate: string) => Promise<void | boolean>;
  overlappingTrainingCount?: number;
  onSaveReflection?: (reflection: string, happiness: number, dayId: string) => Promise<void | boolean>;
  onSaveAttendance: (notes: string, dayId: string) => Promise<void | boolean>;
  onSaveWorkoutNotes: (
    notes: string,
    dayId: string,
    extra?: { selectedWorkout?: string; checklistCompleted?: string[]; videoWatched?: boolean }
  ) => Promise<void | boolean>;
  onCompleteDay: (dayId: string) => Promise<void | boolean>;
  bodyMetricLogs?: BodyMetricPoint[];
  onCustomTaskSubmitted?: (
    dayId: string,
    customTaskId: string,
    submission: NonNullable<ProgramDayCustomTaskDTO["submission"]>,
    dayCompleted?: boolean
  ) => void;
  userName?: string | null;
  userAvatarUrl?: string | null;
  userSubtitle?: string | null;
  userEmail?: string | null;
  userGender?: string | null;
  userAge?: number | null;
  streakDays?: number;
  graceDaysRemaining?: number;
  onOpenGrowthAnalytics?: () => void;
  plans?: PlanOption[];
  selectedProgramId?: string;
  onSelectPlan?: (programId: string) => void;
  isStandalone?: boolean;
  isHomeLoading?: boolean;
  isSubscribed?: boolean;
  trackingAccess?: TrackingAccessStatusDTO;
  trackingPassPlans?: TrackingPassPlanDTO[];
  onSelectTrackingPass?: (planId: string) => void;
  checkoutLoadingPlanId?: string | null;
  globalMonthlyDays?: PlanDay[];
  enrolledPrograms?: MyPlanIndexItem[];
  onOpenProgram?: (programId: string) => void;
  onOpenProgramTask?: (programId: string) => void;
  onOpenMyPrograms?: () => void;
  onOpenProfile?: () => void;
  onBackToHome?: () => void;
  autoOpenTaskNonce?: number;
  homeSelectedDateKey?: string;
  todayDateKey?: string;
  onSelectHomeDate?: (dateKey: string) => void;
  onOpenMetricsSubtab?: () => void;
}) {
  const { locale, t } = useLocale();
  const isId = locale === "id";
  const activeEnrolledPrograms = enrolledPrograms.filter((p) => !p.isCompleted);
  const activeHybridCount = activeEnrolledPrograms.filter((p) => p.locationType === "HYBRID").length;
  const activeOnlineCount = activeEnrolledPrograms.filter((p) => p.locationType === "ONLINE").length;
  const activeOnsiteCount = activeEnrolledPrograms.filter((p) => p.locationType === "ONSITE").length;
  // Core daily wellness tracking (Sleep, Meal, Water, Steps) is free for all signed-in members.
  const isFeatureLocked = false;
  void [isSubscribed, trackingPassPlans, onSelectTrackingPass, checkoutLoadingPlanId];

  const { checks, activities, initialDone, pendingTasksCount: rawPendingCount } = evaluateDayTaskState(day, checklist);
  const programTodayTotalTasks = activeEnrolledPrograms.reduce(
    (acc, p) => acc + (p.todayTotalTasksCount ?? 0),
    0
  );
  const programTodayCompletedTasks = activeEnrolledPrograms.reduce(
    (acc, p) => acc + (p.todayCompletedTasksCount ?? 0),
    0
  );
  const programTodayPendingTasks = Math.max(0, programTodayTotalTasks - programTodayCompletedTasks);
  const standalonePendingCount =
    (initialDone[0] ? 0 : 1) +
    (initialDone[2] ? 0 : 1) +
    (initialDone[3] ? 0 : 1) +
    ((day?.userProgress?.stepsCount ?? 0) > 0 ? 0 : 1) +
    programTodayPendingTasks;
  const programTrainingPendingCount =
    (day && !initialDone[1] ? 1 : 0) +
    (day?.customTasks ?? []).filter((ct) => !ct.submission).length;
  const pendingTasksCount = isStandalone
    ? isFeatureLocked
      ? 0
      : standalonePendingCount
    : programTrainingPendingCount;
  void rawPendingCount;

  const currentDayNumber = day?.dayNumber || plan?.today?.dayNumber || 0;
  // Both HYBRID (from batch start) and ONLINE (from join date) obey WIB calendar drip windows
  const hasCalendarSchedule = Boolean(day?.unlockDate);
  const locked = hasCalendarSchedule
    ? !day || !day.isCalendarUnlocked || day.isPast2359
    : !day;
  const fullProgramDays = allProgramDays && allProgramDays.length > 0 ? allProgramDays : historyDays;

  void _onOpenDetails;
  void _userEmail;
  const [widgetIndex, setWidgetIndex] = useState<0 | 1 | 2>(1);
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showHomeCalendarModal, setShowHomeCalendarModal] = useState(false);
  const [calendarViewMonth, setCalendarViewMonth] = useState<{ year: number; month: number }>(() => {
    const w = getWibCalendarDate(new Date());
    return { year: w.year, month: w.month };
  });
  const [habitOpenRequest, setHabitOpenRequest] = useState<{
    habit: "sleep" |"meal" |"water" |"steps";
    nonce: number;
  } | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<string>(() =>
    isStandalone && homeSelectedDateKey
      ? `standalone-${homeSelectedDateKey}`
      : day?.id ||""
  );
  useEffect(() => {
    if (isStandalone && homeSelectedDateKey) {
      setSelectedDayId(`standalone-${homeSelectedDateKey}`);
      return;
    }
    if (day?.id) {
      setSelectedDayId(day.id);
    }
  }, [isStandalone, homeSelectedDateKey, day?.id]);

  const sortedProgramDays = useMemo(() => {
    const list =
      fullProgramDays && fullProgramDays.length > 0
        ? fullProgramDays
        : day
        ? [day]
        : [];
    return [...list].sort((a, b) => a.dayNumber - b.dayNumber);
  }, [fullProgramDays, day]);

  const activeSelectedDay = useMemo(
    () =>
      sortedProgramDays.find((d) => d.id === selectedDayId) ||
      day ||
      sortedProgramDays[0] ||
      null,
    [sortedProgramDays, selectedDayId, day]
  );

  const baseTodayDayNum = currentDayNumber > 0 ? currentDayNumber : 1;
  const getProgramDayDate = (d: PlanDay | null | undefined): Date => {
    if (d?.unlockDate) {
      const parsed = new Date(d.unlockDate);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    const dayNum = d?.dayNumber || baseTodayDayNum;
    const diffDays = dayNum - baseTodayDayNum;
    return new Date(Date.now() + diffDays * 86400000);
  };

  const localeTag = locale === "id" ? "id-ID" : "en-GB";

  const effectiveTodayKey = useMemo(
    () =>
      todayDateKey ||
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()),
    [todayDateKey]
  );

  const effectiveSelectedKey =
    homeSelectedDateKey ||
    activeSelectedDay?.wibDateKey ||
    effectiveTodayKey;

  // O(9) GPU-composited centered 5-date ribbon carousel (2 hidden buffer slots each side for seamless gliding)
  const centeredNineDates = useMemo(() => {
    if (!isStandalone) return [];
    const [yStr, mStr, dStr] = effectiveSelectedKey.split("-");
    const baseYear = Number(yStr) || 2026;
    const baseMonthIdx = (Number(mStr) || 1) - 1;
    const baseDay = Number(dStr) || 1;
    // Noon UTC avoids any boundary drift when formatting in Asia/Jakarta
    const baseUtcNoon = Date.UTC(baseYear, baseMonthIdx, baseDay, 5, 0, 0);
    const monthFmt = new Intl.DateTimeFormat(localeTag, {
      month: "short",
      timeZone: "Asia/Jakarta",
    });
    const dayFmt = new Intl.DateTimeFormat(localeTag, {
      day: "2-digit",
      timeZone: "Asia/Jakarta",
    });
    const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

    return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((offset) => {
      const dt = new Date(baseUtcNoon + offset * 86400000);
      const dateKey = keyFmt.format(dt);
      const w = getWibCalendarDate(dt);
      return {
        offset,
        dateKey,
        year: w.year,
        month: w.month,
        monthLabel: monthFmt.format(dt),
        dayLabel: dayFmt.format(dt),
        isVisibleWindow: offset >= -2 && offset <= 2,
        isSelectedCenter: offset === 0,
        isToday: dateKey === effectiveTodayKey,
        isFuture: dateKey > effectiveTodayKey,
      };
    });
  }, [isStandalone, effectiveSelectedKey, effectiveTodayKey, localeTag]);

  const stripTrackRef = useRef<HTMLDivElement | null>(null);
  const prevStripKeyRef = useRef<string>(effectiveSelectedKey);
  const dateSwipeStartXRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const prevKey = prevStripKeyRef.current;
    prevStripKeyRef.current = effectiveSelectedKey;
    if (!isStandalone || prevKey === effectiveSelectedKey) return;

    const prevDt = parseWibDateKey(prevKey);
    const nextDt = parseWibDateKey(effectiveSelectedKey);
    if (!prevDt || !nextDt) return;

    const rawDiffDays = Math.round((nextDt.getTime() - prevDt.getTime()) / 86400000);
    if (rawDiffDays === 0) return;

    const clampedDiff = Math.max(-2, Math.min(2, rawDiffDays));
    const startPct = -40 + clampedDiff * 20;
    const trackEl = stripTrackRef.current;
    if (trackEl && typeof trackEl.animate === "function") {
      trackEl.getAnimations?.().forEach((anim) => anim.cancel());
      trackEl.animate(
        [
          { transform: `translate3d(${startPct}%, 0, 0)` },
          { transform: "translate3d(-40%, 0, 0)" },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }
      );
    }
  }, [isStandalone, effectiveSelectedKey]);

  const handleChooseCalendarDate = (dateKey: string) => {
    if (!dateKey || dateKey > effectiveTodayKey) return;
    setSelectedDayId(`standalone-${dateKey}`);
    onSelectHomeDate?.(dateKey);
    setShowHomeCalendarModal(false);
  };

  const bannerRefDay = isStandalone ? activeSelectedDay : day || activeSelectedDay;
  const activeDayNum = bannerRefDay?.dayNumber || baseTodayDayNum;
  const activeDayTypeLabel =
    bannerRefDay?.dayType === "TRAINING_DAY"
      ? locale === "id"
        ? "Hari Latihan"
        : "Training Day"
      : bannerRefDay?.dayType === "REST_DAY"
        ? locale === "id"
          ? "Hari Istirahat"
          : "Rest Day"
        : locale === "id"
          ? "Hari Pertemuan"
          : "Meetup Day";
  void activeDayTypeLabel;

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isUpcoming = !isStandalone && !!program?.isUpcoming;
  const activeWidget: 0 | 1 | 2 = isStandalone
    ? widgetIndex === 0
      ? 1
      : widgetIndex
    : isUpcoming
      ? 0
      : widgetIndex;

  useEffect(() => {
    if (!isStandalone) return;
    onOpenMetricsSubtab?.();
  }, [isStandalone, onOpenMetricsSubtab]);

  if (!program && !isStandalone) {
    return <MyPlanNoPlanPage onExplore={onExplore} />;
  }

  const currentIndex = Math.max(
    0,
    (plans || []).findIndex((p) => p.programId === (selectedProgramId || program?.id ||""))
  );
  const totalPlans = plans && plans.length > 0 ? plans.length : 1;

  const handlePrevPlan = () => {
    if (plans && plans.length > 1) {
      const prevIdx = (currentIndex - 1 + plans.length) % plans.length;
      if (plans[prevIdx]) {
        onSelectPlan?.(plans[prevIdx].programId);
      }
    }
  };

  const handleNextPlan = () => {
    if (plans && plans.length > 1) {
      const nextIdx = (currentIndex + 1) % plans.length;
      if (plans[nextIdx]) {
        onSelectPlan?.(plans[nextIdx].programId);
      }
    }
  };

  const communityUrl = safeHttpUrl(program?.communityLink);
  const destinationCommunityUrl =
    communityUrl ||
    buildConciergeWhatsAppUrl(
      `Hello Concierge, I would like to join the community group for: ${program?.title ||"Program"}`
    );

  const handleConfirmCommunityProceed = () => {
    setShowCommunityModal(false);
    if (typeof window !== "undefined") {
      window.open(destinationCommunityUrl,"_blank","noopener,noreferrer");
    }
  };

  const handleWidgetTouchStart = (e: React.TouchEvent) => {
    if (isFeatureLocked) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleWidgetTouchEnd = (e: React.TouchEvent) => {
    if (isFeatureLocked || isUpcoming || touchStartXRef.current === null || touchStartYRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    // Only switch tabs on clear, deliberate horizontal swipes (not vertical scrolling)
    const minTab = isStandalone ? 1 : 0;
    const maxTab = isStandalone ? 2 : 1;
    if (Math.abs(deltaX) > 80 && Math.abs(deltaX) > Math.abs(deltaY) * 2) {
      if (deltaX < -80) {
        setWidgetIndex((prev) => {
          const next = prev < maxTab ? ((prev + 1) as 0 | 1 | 2) : prev;
          if (isStandalone && next === 2) {
            onOpenMetricsSubtab?.();
          }
          return next;
        });
      } else if (deltaX > 80) {
        setWidgetIndex((prev) => (prev > minTab ? ((prev - 1) as 0 | 1 | 2) : prev));
      }
    }
  };

  const showSubtabs = !isStandalone && !!program;
  const subtabs = isUpcoming
    ? ([{ index: 0 as const, label: "Info", count: 0 }] as const)
    : ([
        { index: 1 as const, label: t.myPlan.subtabTasks, count: pendingTasksCount },
        { index: 0 as const, label: "Info", count: 0 },
      ] as const);

  const bannerTodayFocusTitle =
    bannerRefDay?.title?.trim() ||
    (bannerRefDay?.dayType === "TRAINING_DAY"
      ? isId
        ? "Latihan Terjadwal & Pemulihan Aktif"
        : "Scheduled Training & Active Conditioning"
      : activeSelectedDay?.dayType === "REST_DAY"
        ? isId
          ? "Pemulihan Tubuh, Tidur & Nutrisi"
          : "Full Body Recovery, Sleep & Nutrition"
        : isId
          ? "Sesi Komunitas & Evaluasi Bersama"
          : "Community Session & Cohort Check-In");

  const totalProgramDays = program?.totalDays || program?.durationDays || fullProgramDays.length || 0;

  return (
    <div className="w-full space-y-4 sm:space-y-5 pb-16">
      {/* 0. Home Top Smooth Centered 5-Date Index Strip (Other dates glide smoothly to center; center opens Calendar) */}
      {isStandalone && (
        <div
          onTouchStart={(e) => {
            e.stopPropagation();
            dateSwipeStartXRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            e.stopPropagation();
            const startX = dateSwipeStartXRef.current;
            dateSwipeStartXRef.current = null;
            if (startX === null || isFeatureLocked) return;
            const deltaX = e.changedTouches[0].clientX - startX;
            if (Math.abs(deltaX) < 32) return;
            const targetOffset = deltaX > 0 ? -1 : 1;
            const targetSlot = centeredNineDates.find((s) => s.offset === targetOffset);
            if (targetSlot && !targetSlot.isFuture) {
              handleChooseCalendarDate(targetSlot.dateKey);
            }
          }}
          style={{
            WebkitMaskImage: "linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 14%, black 24%, black 76%, rgba(0,0,0,0.75) 86%, rgba(0,0,0,0.2) 100%)",
            maskImage: "linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 14%, black 24%, black 76%, rgba(0,0,0,0.75) 86%, rgba(0,0,0,0.2) 100%)",
          }}
          className={`relative w-full overflow-hidden select-none ${
            isFeatureLocked ? "opacity-65 pointer-events-none" : ""
          }`}
        >
          {/* Subtle dark edge fade overlays */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-14 z-20 bg-gradient-to-r from-zinc-950/12 via-zinc-950/[0.04] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-14 z-20 bg-gradient-to-l from-zinc-950/12 via-zinc-950/[0.04] to-transparent"
          />

          {/* Fixed Center Active Backdrop Pill so date items glide seamlessly through the center slot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-[40%] w-[20%] px-0.5 sm:px-1 z-0"
          >
            <div className="date-pill-bell w-full h-full border-0 bg-zinc-950/10 dark:bg-white/20 backdrop-blur-md" />
          </div>

          <div
            ref={stripTrackRef}
            style={{ transform: "translate3d(-40%, 0, 0)" }}
            className="relative z-10 flex items-stretch will-change-transform"
          >
            {centeredNineDates.map((slot) => {
              const isDisabled = isFeatureLocked || slot.isFuture || !slot.isVisibleWindow;
              return (
                <div
                  key={slot.dateKey}
                  style={{ flex: "0 0 20%" }}
                  className="px-0.5 sm:px-1 shrink-0"
                >
                  <button
                    type="button"
                    disabled={isDisabled}
                    tabIndex={slot.isVisibleWindow ? 0 : -1}
                    aria-hidden={!slot.isVisibleWindow || undefined}
                    onClick={() => {
                      if (isDisabled) return;
                      if (slot.isSelectedCenter) {
                        setCalendarViewMonth({ year: slot.year, month: slot.month });
                        setShowHomeCalendarModal(true);
                      } else {
                        handleChooseCalendarDate(slot.dateKey);
                      }
                    }}
                    aria-pressed={slot.isSelectedCenter}
                    aria-label={
                      slot.isFuture
                        ? `${slot.monthLabel} ${slot.dayLabel} (${isId ? "Akan datang" : "Upcoming"})`
                        : slot.isSelectedCenter
                          ? `${slot.monthLabel} ${slot.dayLabel}${slot.isToday ? (isId ? " · Hari ini" : " · Today") : ""} — ${isId ? "Buka kalender" : "Open calendar"}`
                          : `${slot.monthLabel} ${slot.dayLabel}${slot.isToday ? (isId ? " · Hari ini" : " · Today") : ""} — ${isId ? "Pindah ke tanggal ini" : "Switch to this date"}`
                    }
                    className={`date-pill-bell w-full relative py-2.5 px-1 border-0 flex flex-col items-center justify-center text-center transition-[background-color,color,opacity] duration-200 ease-out ${
                      slot.isFuture
                        ? "opacity-35 cursor-default text-zinc-400 dark:text-white/45"
                        : slot.isSelectedCenter
                          ? "bg-transparent text-zinc-950 dark:text-white cursor-pointer"
                          : slot.isToday
                            ? "bg-zinc-950/10 dark:bg-white/20 backdrop-blur-md text-zinc-950 dark:text-white hover:bg-zinc-950/15 dark:hover:bg-white/30 cursor-pointer active:scale-95"
                            : "bg-transparent hover:bg-zinc-950/5 dark:hover:bg-white/15 text-zinc-700 dark:text-white/85 cursor-pointer active:scale-95"
                    }`}
                  >
                    <span
                      className={`text-[10px] sm:text-[11px] font-geometric font-semibold uppercase tracking-[0.08em] leading-none transition-colors duration-200 ${
                        slot.isFuture
                          ? "text-zinc-400 dark:text-white/45"
                          : slot.isSelectedCenter || slot.isToday
                            ? "text-zinc-700 dark:text-white/90"
                            : "text-zinc-500 dark:text-white/75"
                      }`}
                    >
                      {slot.monthLabel}
                    </span>

                    <span
                      className={`text-lg sm:text-xl font-geometric tabular-nums leading-none mt-1 transition-colors duration-200 ${
                        slot.isFuture
                          ? "font-medium text-zinc-400 dark:text-white/45"
                          : slot.isSelectedCenter || slot.isToday
                            ? "font-bold text-zinc-950 dark:text-white"
                            : "font-semibold text-zinc-800 dark:text-white/95"
                      }`}
                    >
                      {slot.dayLabel}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Greeting & Motivational Prompt Widget below Date Strip */}
      {isStandalone && (
        <div className="glass-widget w-full p-4 sm:p-5 space-y-1.5">
          <p className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none">
            HI, {(userName?.trim().split(/\s+/)[0] || "Member").toUpperCase()}
          </p>
          <p className="text-base sm:text-lg font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-snug">
            {isId
              ? "Siap menaklukkan targetmu hari ini?"
              : "Ready to lock in today’s discipline?"}
          </p>
        </div>
      )}

      {/* Streak Widget directly above Wellness Score */}
      {isStandalone && (
        <div className="glass-widget w-full p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none">
              STREAK
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                {streakDays}
              </span>
              <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                {isId ? "Hari" : streakDays === 1 ? "Day" : "Days"}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div aria-hidden="true" className="flex items-end gap-1.5">
              {Array.from({ length: 7 }, (_, idx) => {
                const isLit = idx < Math.min(7, streakDays);
                return (
                  <span
                    key={idx}
                    style={
                      isLit
                        ? { backgroundColor: "var(--semantic-green-dot)" }
                        : undefined
                    }
                    className={`w-[5px] transition-colors ${
                      isLit
                        ? "h-5 opacity-100"
                        : "h-3 bg-zinc-950/15 dark:bg-white/15"
                    }`}
                  />
                );
              })}
            </div>
            {graceDaysRemaining > 0 && (
              <span className="text-[10px] font-geometric font-medium text-[var(--ink-muted)] tabular-nums leading-none">
                {isId
                  ? `Grace: ${graceDaysRemaining} hari`
                  : `Grace: ${graceDaysRemaining}d`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 1. Hero Visual: Centered Wellness Score Widget */}
      {isStandalone ? (
        <BodyChatHero
          isId={isId}
          isLoading={isHomeLoading}
          userName={userName}
          healthPercent={(() => {
            const p = activeSelectedDay?.userProgress;
            if (!p) return 0;
            const sleepMins =
              p.sleepDurationMinutes ??
              computeSafeSleepMinutes(p.bedtime ?? null, p.wakeTime ?? null);
            const avgScore =
              (computeSleepScore(sleepMins) +
                computeMealAdherenceScore(p.mealCompliance) +
                computeWaterScore(p.waterMl ?? 0) +
                computeStepsScore(p.stepsCount ?? 0)) /
              4;
            return Math.round(avgScore * 100);
          })()}
          joinedProgramsCount={enrolledPrograms.length}
          streakDays={streakDays}
          graceDaysRemaining={graceDaysRemaining}
          onOpenProfile={onOpenProfile}
          onOpenPrograms={onOpenMyPrograms || onViewAllPrograms}
        />
      ) : (
        <section className="relative w-full bg-zinc-900 shadow-sm border border-zinc-200/80 dark:border-white/10 min-h-[195px] sm:min-h-[225px] flex flex-col justify-between p-4 sm:p-6 text-white">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {program?.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={program.coverImage} alt="" className="w-full h-full object-cover object-center" />
            ) : (
              <div className="w-full h-full bg-zinc-800" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/30" />
          </div>

          {/* Top Row: Community Profile/Logo (Date removed per clean Program Banner design) */}
          <div className="relative z-10 flex items-center justify-start gap-2">
            <div
              className="inline-flex items-center gap-2 px-2.5 py-1.5 backdrop-blur-md border border-white/15 max-w-[80%] min-w-0"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.42)" }}
            >
              {program?.organizationLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={program.organizationLogo}
                  alt={program.organizationName ||"Community"}
                  className="w-5 h-5 object-cover shrink-0"
                />
              ) : (
                <span className="w-5 h-5 bg-white/20 flex items-center justify-center shrink-0 text-white">
                  <Users className="w-3 h-3" />
                </span>
              )}
              <span className="text-xs font-semibold text-white truncate leading-tight">
                {program?.organizationName || program?.coachName ||"Community"}
              </span>
            </div>
          </div>

          {/* Bottom Row: Today's Focus + Day X of Y Progress Bar */}
          <div className="relative z-20 flex flex-col items-start gap-2.5 pt-7 w-full">
            <div className="space-y-0.5 max-w-full">
              <span className="text-[10px] font-mono uppercase tracking-wider text-white/70 block">
                {isId ? "Fokus Hari Ini" : "Today's Focus"}
              </span>
              <h2 className="text-base sm:text-lg font-geometric font-semibold text-white leading-snug line-clamp-2">
                {bannerTodayFocusTitle}
              </h2>
            </div>

            {(() => {
              const total = Math.max(totalProgramDays, activeDayNum, 1);
              const pct = Math.min(100, Math.max(0, Math.round((activeDayNum / total) * 100)));
              return (
                <div className="w-full space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-white/85">
                    <span>
                      {isId ? `Hari ${activeDayNum} dari ${total}` : `Day ${activeDayNum} of ${total}`}
                    </span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Program progress Day ${activeDayNum} of ${total}`}
                    className="w-full h-1.5 bg-white/25 overflow-hidden"
                  >
                    <div
                      className="h-full bg-white transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 2 & 3. Subtabs + Content Widgets */}
      <div
        aria-disabled={isFeatureLocked || undefined}
        className={
          isFeatureLocked
            ? "space-y-4 sm:space-y-5 opacity-45 grayscale-[25%] select-none pointer-events-none"
            : "space-y-4 sm:space-y-5"
        }
      >
        {showSubtabs && (
          <div
            role="tablist"
            aria-label="Program sections"
            className={`border-0 grid gap-2 py-0.5 ${
              isUpcoming ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            {subtabs.map(({ index, label, count }) => {
              const active = activeWidget === index;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={isFeatureLocked}
                  tabIndex={isFeatureLocked ? -1 : undefined}
                  onClick={() => {
                    if (isFeatureLocked) return;
                    setWidgetIndex(index);
                  }}
                  className={`relative h-10 px-3 border-0 text-xs font-geometric font-semibold uppercase tracking-[0.12em] flex flex-col items-center justify-center gap-1 transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? "bg-white/20 backdrop-blur-md text-white"
                      : isStandalone
                        ? "bg-transparent text-white/55 hover:text-white/85"
                        : "bg-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span>{label}</span>
                    {count > 0 && (
                      <span
                        aria-label="Incomplete tasks"
                        className="semantic-badge-box w-1.5 h-1.5 bg-[var(--semantic-red-dot)] shrink-0"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 4. Respective content widgets */}
        <div
          onTouchStart={handleWidgetTouchStart}
          onTouchEnd={handleWidgetTouchEnd}
          className="transition-all duration-200"
        >
          {!isStandalone && program && activeWidget === 0 && (
            <div className="block">
              <ProgramPreparationWidgets
                program={program}
                days={fullProgramDays}
                currentDayId={day?.id}
                onSwitchWidget={setWidgetIndex}
                onOpenReport={() => setShowReportModal(true)}
                onOpenCommunity={() => setShowCommunityModal(true)}
              />
            </div>
          )}

          {!isUpcoming && (
            <>
              <div className={activeWidget === 1 ? "block space-y-5" : "hidden"}>
                {/* 1 & 2. Daily Tasks Progress / day + Sleep, Meal, Water, Steps (or Program-only tasks in detail view) */}
                {isStandalone && isHomeLoading ? (
                  <div className="space-y-4" role="status" aria-label="Loading daily check-in">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="h-28 skeleton-block" />
                      <div className="h-28 skeleton-block" />
                      <div className="h-28 skeleton-block" />
                      <div className="h-28 skeleton-block" />
                    </div>
                    <div className="h-20 skeleton-block" />
                  </div>
                ) : day ? (
                  <DailyCheckIn
                    key={day.id}
                    day={day}
                    pastDays={historyDays}
                    allProgramDays={allProgramDays}
                    communityLink={program?.communityLink}
                    coachName={program?.coachName}
                    onOpenCommunity={() => setShowCommunityModal(true)}
                    programTitle={program?.title ||"Daily Wellness"}
                    programVenueAddress={program?.venueAddress}
                    locked={isFeatureLocked ? true : locked}
                    isAnytime={!hasCalendarSchedule}
                    isStandalone={isStandalone}
                    isProgramOnly={!isStandalone}
                    isFeatureLocked={isFeatureLocked}
                    extraTotalTasks={isStandalone ? programTodayTotalTasks : 0}
                    extraCompletedTasks={isStandalone ? programTodayCompletedTasks : 0}
                    autoOpenProgramTaskNonce={!isStandalone ? autoOpenTaskNonce : 0}
                    autoOpenHabitRequest={isStandalone ? habitOpenRequest : null}
                    nextPendingProgram={
                      isStandalone
                        ? (() => {
                            const nextProg = activeEnrolledPrograms.find(
                              (p) => !p.isUpcoming && !p.isCompleted && !p.todayCoreTaskDone
                            );
                            if (!nextProg) return null;
                            const dt = (nextProg.todayDayType ||"").toUpperCase();
                            const taskTitle =
                              dt === "REST_DAY"
                                ? "Rest Activity"
                                : dt && dt !== "TRAINING_DAY"
                                  ? "Connect"
                                  : "Online Training";
                            return {
                              programId: nextProg.programId,
                              title: nextProg.title,
                              taskTitle,
                            };
                          })()
                        : null
                    }
                    onOpenProgramTask={onOpenProgramTask || onOpenProgram}
                    onBackToHome={!isStandalone ? onBackToHome : undefined}
                    activities={activities}
                    checks={checks}
                    initialDone={initialDone}
                    onToggleCheck={onToggleCheck}
                    onSyncChecklist={onSyncChecklist}
                    onSelectWorkout={onSelectWorkout}
                    onOpenVideo={onOpenVideo}
                    onSaveSleep={onSaveSleep}
                    onSaveAttendance={onSaveAttendance}
                    onSaveWorkoutNotes={onSaveWorkoutNotes}
                    onSaveMeal={onSaveMeal}
                    onSaveWater={onSaveWater}
                    onSaveSteps={onSaveSteps}
                    onLogSelfBodyWeight={onLogSelfBodyWeight}
                    latestWeightKg={
                      [...bodyMetricLogs]
                        .filter((m) => typeof m.weightKg === "number" && m.weightKg > 20 && m.weightKg < 300)
                        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0]
                        ?.weightKg ?? null
                    }
                    onAddExtraWorkout={onAddExtraWorkout}
                    onUpdateExtraWorkout={onUpdateExtraWorkout}
                    onDeleteExtraWorkout={onDeleteExtraWorkout}
                    overlappingTrainingCount={overlappingTrainingCount}
                    onSaveReflection={onSaveReflection}
                    onCompleteDay={onCompleteDay}
                    onCustomTaskSubmitted={onCustomTaskSubmitted}
                    widgetIndex={widgetIndex}
                    onSwitchWidget={setWidgetIndex}
                    selectedDayId={selectedDayId}
                    onSelectDayId={setSelectedDayId}
                  />
                ) : (
                  <EmptyState title={t.myPlan.noTasksToday} description={t.myPlan.noTasksTodayDesc} />
                )}

                {/* 3. Active Coaching, Body Metrics & Monthly Progress */}
                {isStandalone && (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() =>
                        activeEnrolledPrograms.length > 0
                          ? (onOpenMyPrograms || onViewAllPrograms)?.()
                          : onExplore()
                      }
                      className="glass-widget w-full min-h-[76px] p-4 hover:opacity-95 flex items-center justify-between gap-2 text-left transition active:scale-[0.98] cursor-pointer"
                    >
                      <div className="w-full min-w-0">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none truncate">
                              HYBRID COACHING
                            </span>
                            <span className="block text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-none tabular-nums">
                              {activeHybridCount}
                            </span>
                          </div>
                          <div className="space-y-1.5 min-w-0 border-l border-zinc-200/70 dark:border-white/[0.08] pl-3">
                            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none truncate">
                              ONLINE COACHING
                            </span>
                            <span className="block text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-none tabular-nums">
                              {activeOnlineCount}
                            </span>
                          </div>
                          <div className="space-y-1.5 min-w-0 border-l border-zinc-200/70 dark:border-white/[0.08] pl-3">
                            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none truncate">
                              ONSITE COACHING
                            </span>
                            <span className="block text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-none tabular-nums">
                              {activeOnsiteCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>

                    <BodyAnatomyWidget
                      bodyMetricLogs={bodyMetricLogs}
                      activeCoachingTitle={activeEnrolledPrograms[0]?.title ?? null}
                      onLogSelfBodyWeight={onLogSelfBodyWeight}
                    />

                    <WellnessPerformanceCard
                      trainingOnly
                      days={fullProgramDays}
                      globalMonthlyDays={globalMonthlyDays}
                      currentDayNumber={currentDayNumber}
                      selectedDateKey={effectiveSelectedKey}
                      selectedFocusDay={activeSelectedDay}
                      bodyMetricLogs={bodyMetricLogs}
                      programId={program?.id ||"standalone-wellness"}
                      userGender={userGender}
                      userAge={userAge}
                    />
                  </div>
                )}
              </div>

            </>
          )}
        </div>
      </div>

      {/* Lightweight Home Calendar Date Picker Modal (Pure O(42) math, zero DB fetch until a date is chosen) */}
      {isStandalone &&
        showHomeCalendarModal &&
        typeof document !== "undefined" &&
        createPortal(
          (() => {
            const { year: viewYear, month: viewMonth } = calendarViewMonth;
            const monthLabel = new Intl.DateTimeFormat(
              locale === "id" ? "id-ID" : "en-US",
              { month: "long", year: "numeric" }
            ).format(new Date(viewYear, viewMonth, 1));

            const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
            const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
            const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

            const [todayYStr, todayMStr] = effectiveTodayKey.split("-");
            const todayYear = Number(todayYStr) || viewYear;
            const todayMonthIdx = (Number(todayMStr) || 1) - 1;
            const canGoNextMonth =
              viewYear < todayYear ||
              (viewYear === todayYear && viewMonth < todayMonthIdx);

            const stepCalendarMonth = (delta: number) => {
              const dt = new Date(viewYear, viewMonth + delta, 1);
              setCalendarViewMonth({ year: dt.getFullYear(), month: dt.getMonth() });
            };

            return (
              <div
                onClick={() => setShowHomeCalendarModal(false)}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                className="fixed inset-0 z-[100] bg-black/65 flex items-center justify-center p-4 animate-in fade-in duration-150"
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={isId ? "Pilih tanggal" : "Select date"}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm bg-[#f6f6f4] dark:bg-[#161616] border border-zinc-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepCalendarMonth(-1)}
                        aria-label={isId ? "Bulan sebelumnya" : "Previous month"}
                        className="w-8 h-8 bg-[#ececea] dark:bg-white/10 hover:bg-zinc-300/70 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 flex items-center justify-center transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-2 text-sm font-geometric font-semibold text-zinc-950 dark:text-white">
                        {monthLabel}
                      </span>
                      <button
                        type="button"
                        disabled={!canGoNextMonth}
                        onClick={() => stepCalendarMonth(1)}
                        aria-label={isId ? "Bulan berikutnya" : "Next month"}
                        className="w-8 h-8 bg-[#ececea] dark:bg-white/10 hover:bg-zinc-300/70 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 disabled:opacity-30 flex items-center justify-center transition cursor-pointer disabled:cursor-default"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleChooseCalendarDate(effectiveTodayKey)}
                        className="h-8 px-2.5 bg-[#ececea] dark:bg-white/10 hover:bg-zinc-300/70 text-[11px] font-geometric font-semibold text-zinc-900 dark:text-white transition cursor-pointer"
                      >
                        {isId ? "Hari Ini" : "Today"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowHomeCalendarModal(false)}
                        aria-label={isId ? "Tutup kalender" : "Close calendar"}
                        className="w-8 h-8 bg-[#ececea] dark:bg-white/10 hover:bg-zinc-300/70 text-zinc-600 dark:text-zinc-300 flex items-center justify-center transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-geometric font-semibold uppercase text-zinc-400 dark:text-zinc-500">
                    {(isId
                      ? ["Min","Sen","Sel","Rab","Kam","Jum","Sab"]
                      : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
                    ).map((w) => (
                      <span key={w}>{w}</span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: totalCells }, (_, idx) => {
                      const dateNum = idx - firstWeekday + 1;
                      if (dateNum < 1 || dateNum > daysInMonth) {
                        return <div key={`empty-${idx}`} className="h-10" />;
                      }

                      const cellKey = `${viewYear}-${String(viewMonth + 1).padStart(2,"0")}-${String(dateNum).padStart(2,"0")}`;
                      const isFutureCell = cellKey > effectiveTodayKey;
                      const isSelectedCell = cellKey === effectiveSelectedKey;
                      const isTodayCell = cellKey === effectiveTodayKey;

                      return (
                        <button
                          key={cellKey}
                          type="button"
                          disabled={isFutureCell}
                          onClick={() => handleChooseCalendarDate(cellKey)}
                          className={`h-10 flex flex-col items-center justify-center transition relative ${
                            isFutureCell
                              ? "opacity-30 cursor-default text-zinc-400 dark:text-zinc-600"
                              : isSelectedCell
                                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold cursor-pointer active:scale-95"
                                : isTodayCell
                                  ? "bg-zinc-200/95 dark:bg-white/20 text-zinc-950 dark:text-white font-bold cursor-pointer active:scale-95"
                                  : "bg-[#ececea] dark:bg-white/[0.06] text-zinc-900 dark:text-zinc-200 hover:bg-zinc-300/60 dark:hover:bg-white/10 cursor-pointer active:scale-95"
                          }`}
                        >
                          <span className="text-xs font-geometric tabular-nums leading-none">
                            {dateNum}
                          </span>
                          {isTodayCell && (
                            <span
                              aria-hidden="true"
                              className="semantic-badge-box mt-0.5 w-1 h-1 bg-[var(--semantic-green)]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })(),
          getModalPortalRoot()
        )}

      {/* External Community Disclaimer Modal */}
      {showCommunityModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <div className="relative w-full max-w-sm bg-white dark:bg-[#161616] border border-zinc-200 dark:border-white/10 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
              <div className="w-12 h-12 bg-zinc-100 dark:bg-white/10 border border-zinc-200 dark:border-white/15 text-zinc-950 dark:text-white flex items-center justify-center mx-auto shadow-2xs">
                <Shield className="w-6 h-6" />
              </div>

              <div className="text-center space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                  {t.myPlan.communityModalTitle}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {t.myPlan.communityModalDesc}
                </p>
                <div className="p-3.5 bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/10 text-left text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {t.myPlan.communityModalNote} {BRAND.name}.
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmCommunityProceed}
                  className="w-full h-10 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold active:scale-[0.98] transition shadow-xs flex items-center justify-center gap-1.5"
                >
                  <span>{t.myPlan.continueExternal}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCommunityModal(false)}
                  className="w-full h-9 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition"
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}

      {showReportModal && (
        <ProgramReportPageView
          programId={program?.id}
          programTitle={program?.title}
          communityLink={program?.communityLink}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}

