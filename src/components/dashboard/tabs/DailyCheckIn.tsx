"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  Dumbbell,
  MessageCircle,
  Trash2,
  Users,
} from "lucide-react";
import { buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { formatWibDateKey } from "@/wellness/utils/timezone";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import { computeSafeSleepMinutes } from "@/wellness/utils/wellness-metrics";
import { InfoPopupModal, getModalPortalRoot } from "./shared";
import { SwipeableDetailPage, type OriginRect } from "@/components/common/SwipeableDetailPage";
import {
  HabitProgressTickGauge,
  HabitZoneTickGauge,
  type HabitMeterTone,
  type HabitTileIndicator,
  type HabitValueParts,
} from "./checkin/HabitMetricHero";
import {
  FillCameraIcon,
  FillChecklistIcon,
  FillDropletIcon,
  FillDumbbellIcon,
  FillFlameIcon,
  FillFootprintsIcon,
  FillHeartIcon,
  FillLockIcon,
  FillMoonIcon,
  FillPlayIcon,
  FillScaleIcon,
  FillSparkleIcon,
  FillTargetIcon,
  FillUsersIcon,
  FillUtensilsIcon,
  type FillIconProps,
} from "./sharedFillIcons";
import {
  deriveDayActivities,
  deriveDayChecks,
  deriveDayDone,
  getTasksForDay,
  getWibResetCountdown,
  type DailyCheckInProps,
} from "./checkin/checkInUtils";
import type { ProgramDayCustomTaskDTO } from "@/wellness/utils/custom-tasks";

const CustomTaskSection = dynamic(
  () => import("./CustomTaskSection").then((m) => m.CustomTaskSection),
  { ssr: false }
);
const TaskForm = dynamic(
  () => import("./checkin/TaskFormModal").then((m) => m.TaskForm),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[100dvh] w-full bg-[#FAFAFA] dark:bg-[#08090b] p-6 space-y-4">
        <div className="h-6 w-28 skeleton-block" />
        <div className="h-36 w-full skeleton-block" />
        <div className="h-12 w-full skeleton-block" />
      </div>
    ),
  }
);
const DailyQuickModals = dynamic(
  () => import("./checkin/DailyQuickModals").then((m) => m.DailyQuickModals),
  { ssr: false }
);

export type { DailyCheckInProps };

export function DailyCheckIn(props: DailyCheckInProps) {
  const { day, locked, activities, checks, initialDone } = props;
  const [done, setDone] = useState<boolean[]>([...initialDone]);
  const initialKey = initialDone.join(",");
  useEffect(() => {
    setDone([...initialDone]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  const [internalSelectedDayId, setInternalSelectedDayId] = useState<string>(day.id);
  useEffect(() => {
    setInternalSelectedDayId(day.id);
  }, [day.id]);

  const selectedDayId = props.selectedDayId || internalSelectedDayId;

  const selectProgramDay = (targetDayId: string) => {
    setInternalSelectedDayId(targetDayId);
    props.onSelectDayId?.(targetDayId);
  };

  const [resetCountdown, setResetCountdown] = useState<string>(() =>
    getWibResetCountdown()
  );
  const [showDailyTasksInfo, setShowDailyTasksInfo] = useState(false);

  // Battery-efficient reset timer: pauses while backgrounded, syncs on visibilitychange, skips redundant re-renders.
  useEffect(() => {
    const syncCountdown = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const next = getWibResetCountdown();
      setResetCountdown((prev) => (prev === next ? prev : next));
    };
    syncCountdown();
    const interval = setInterval(syncCountdown, 60000);
    document.addEventListener("visibilitychange", syncCountdown);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", syncCountdown);
    };
  }, []);

  const [detailOpen, setDetailOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [openCustomTaskId, setOpenCustomTaskId] = useState<string | null>(null);
  const lastAutoOpenNonceRef = useRef<number>(0);
  const lastAutoOpenHabitNonceRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const warmTaskForm = () => {
      void import("./checkin/TaskFormModal");
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(warmTaskForm, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warmTaskForm, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  const programDays = useMemo(() => {
    const list =
      props.allProgramDays && props.allProgramDays.length > 0
        ? props.allProgramDays
        : props.pastDays && props.pastDays.length > 0
          ? props.pastDays
          : [day];
    return [...list].sort((a, b) => a.dayNumber - b.dayNumber);
  }, [props.allProgramDays, props.pastDays, day]);

  const selectedDay = useMemo(
    () => programDays.find((d) => d.id === selectedDayId) || day,
    [programDays, selectedDayId, day]
  );

  const isAnytime = Boolean(props.isAnytime);
  const isSelectedToday = selectedDay.id === day.id;
  const isSelectedPast =
    !isAnytime &&
    !isSelectedToday &&
    (selectedDay.isPast2359 || selectedDay.dayNumber < day.dayNumber);
  const isSelectedFuture =
    !isAnytime &&
    ((!isSelectedToday && !isSelectedPast) || !selectedDay.isCalendarUnlocked);

  const todayDateStr = useMemo(() => {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date());
  }, []);

  const selectedActivities = useMemo(
    () => (isSelectedToday ? activities : deriveDayActivities(selectedDay)),
    [isSelectedToday, activities, selectedDay]
  );

  const selectedChecks = useMemo(
    () => (isSelectedToday ? checks : deriveDayChecks(selectedDay)),
    [isSelectedToday, checks, selectedDay]
  );

  const selectedDone = useMemo(
    () =>
      isSelectedToday
        ? done
        : deriveDayDone(selectedDay, selectedActivities, selectedChecks),
    [isSelectedToday, done, selectedDay, selectedActivities, selectedChecks]
  );

  const isStandalone = Boolean(props.isStandalone);
  const isProgramOnly = Boolean(props.isProgramOnly);
  const isFeatureLocked = Boolean(props.isFeatureLocked);
  const selectedLocked = isFeatureLocked
    ? true
    : isStandalone
      ? Boolean(selectedDay.isPast2359)
      : isAnytime
        ? false
        : isSelectedToday
          ? locked
          : true;
  const tasks = useMemo(() => getTasksForDay(selectedDay.dayType), [selectedDay.dayType]);

  const [detailOriginRect, setDetailOriginRect] = useState<OriginRect | null>(null);

  const captureRect = (el?: HTMLElement | null): OriginRect | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };

  const openDetail = (index: number, rect?: OriginRect | null) => {
    if (isFeatureLocked || isSelectedFuture) return;
    setDetailOriginRect(rect ?? null);
    setStep(index);
    setDetailOpen(true);
  };

  useEffect(() => {
    const nonce = props.autoOpenProgramTaskNonce ?? 0;
    if (
      isProgramOnly &&
      nonce > 0 &&
      nonce !== lastAutoOpenNonceRef.current &&
      !isFeatureLocked
    ) {
      lastAutoOpenNonceRef.current = nonce;
      selectProgramDay(day.id);
      setStep(1);
      setDetailOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.autoOpenProgramTaskNonce, isProgramOnly, isFeatureLocked, day.id]);

  const markDone = (index: number) => {
    if (isSelectedToday) {
      setDone((prev) => prev.map((item, i) => (i === index ? true : item)));
    }
  };

  const currentTask = tasks[step] || tasks[0];

  const [nextTaskPrompt, setNextTaskPrompt] = useState<{
    title: string;
    subtitle: string;
    remainingCount: number;
    Icon: ComponentType<FillIconProps>;
    onContinue: () => void;
  } | null>(null);

  const customTasksList = selectedDay.customTasks || [];
  const selectedDateKey =
    selectedDay.wibDateKey ||
    (selectedDay.unlockDate ? formatWibDateKey(selectedDay.unlockDate) : formatWibDateKey(new Date()));

  const { locale } = useLocale();
  const isId = locale === "id";
  const programTitle = props.programTitle ||"Program";

  // ── Daily Steps Task State (PostgreSQL-backed via UserDailyLog, Multi-Plan Synced) ──
  const steps = selectedDay.userProgress?.stepsCount ?? 0;
  const [stepsModalOpen, setStepsModalOpen] = useState(false);
  const [stepsInput, setStepsInput] = useState<string>(() => (steps > 0 ? String(steps) : ""));
  const [stepsBusy, setStepsBusy] = useState(false);
  const [stepsError, setStepsError] = useState<string | null>(null);

  useEffect(() => {
    const nextSteps = selectedDay.userProgress?.stepsCount ?? 0;
    setStepsInput(nextSteps > 0 ? String(nextSteps) : "");
    setStepsModalOpen(false);
    setStepsError(null);
  }, [selectedDay.id, selectedDay.userProgress?.stepsCount]);

  const openStepsModal = (rect?: OriginRect | null) => {
    if (isFeatureLocked || isSelectedFuture) return;
    setDetailOriginRect(rect ?? null);
    setStepsInput(steps > 0 ? String(steps) : "");
    setStepsError(null);
    setStepsModalOpen(true);
  };

  useEffect(() => {
    const req = props.autoOpenHabitRequest;
    if (
      !req ||
      !req.nonce ||
      req.nonce === lastAutoOpenHabitNonceRef.current ||
      isFeatureLocked ||
      isSelectedFuture
    ) {
      return;
    }
    lastAutoOpenHabitNonceRef.current = req.nonce;
    if (req.habit === "steps") {
      setStepsInput(steps > 0 ? String(steps) : "");
      setStepsError(null);
      setStepsModalOpen(true);
      return;
    }
    const stepMap: Record<"sleep" |"meal" |"water", number> = {
      sleep: 0,
      meal: 2,
      water: 3,
    };
    setStep(stepMap[req.habit]);
    setDetailOpen(true);
  }, [props.autoOpenHabitRequest, isFeatureLocked, isSelectedFuture, steps]);

  const parsedDraftSteps = useMemo(() => {
    const trimmed = stepsInput.trim();
    if (!trimmed) return 0;
    const n = parseInt(trimmed, 10);
    return Number.isNaN(n) ? -1 : n;
  }, [stepsInput]);

  const nutritionSummary = useMemo(
    () => extractNutritionFromMealNotes(selectedDay.userProgress?.mealNotes),
    [selectedDay.userProgress?.mealNotes]
  );
  const loggedCalories =
    (selectedDay.userProgress?.caloriesKcal ?? 0) > 0
      ? selectedDay.userProgress!.caloriesKcal!
      : nutritionSummary.calories;
  const loggedWaterMl =
    (selectedDay.userProgress?.waterMl ?? 0) > 0
      ? selectedDay.userProgress!.waterMl!
      : nutritionSummary.waterMl;
  const loggedSleepMinutes =
    selectedDay.userProgress?.sleepDurationMinutes ??
    computeSafeSleepMinutes(
      selectedDay.userProgress?.bedtime ?? null,
      selectedDay.userProgress?.wakeTime ?? null
    );

  const isCoreDone = (index: number) => {
    if (index === 0) return Boolean(selectedDone[0] || loggedSleepMinutes > 0);
    if (index === 2) return Boolean(selectedDone[2] || loggedCalories > 0);
    if (index === 3) return Boolean(selectedDone[3] || loggedWaterMl > 0);
    return Boolean(selectedDone[index]);
  };

  const stepsDone = steps > 0 || Boolean(selectedDay.userProgress?.isCompleted);
  const activeCoreTaskEntries = tasks
    .map((t, index) => ({ t, index }))
    .filter(({ index }) =>
      isProgramOnly ? index === 1 : isStandalone ? index !== 1 : true
    );
  const coreDoneCount = activeCoreTaskEntries.filter(({ index }) => isCoreDone(index)).length;
  const customDoneCount = isStandalone
    ? 0
    : customTasksList.filter((ct) => Boolean(ct.submission)).length;
  const includeStepsTile = !isProgramOnly;
  const programExtraTotal =
    isStandalone && isSelectedToday ? Math.max(0, props.extraTotalTasks ?? 0) : 0;
  const programExtraCompleted =
    isStandalone && isSelectedToday
      ? Math.max(0, Math.min(programExtraTotal, props.extraCompletedTasks ?? 0))
      : 0;
  const totalTasks =
    activeCoreTaskEntries.length +
    (includeStepsTile ? 1 : 0) +
    (isStandalone ? programExtraTotal : customTasksList.length);
  const completedTasks =
    coreDoneCount +
    (includeStepsTile && stepsDone ? 1 : 0) +
    (isStandalone ? programExtraCompleted : customDoneCount);
  const progressPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // ── Optional Body Weight Log (PostgreSQL-backed via UserBodyMetricLog) ──
  const latestWeightKg = props.latestWeightKg ?? null;
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [weightBusy, setWeightBusy] = useState(false);
  const [weightInput, setWeightInput] = useState<string>(
    latestWeightKg ? String(latestWeightKg) : ""
  );
  const [waistInput, setWaistInput] = useState<string>("");

  useEffect(() => {
    setWeightModalOpen(false);
  }, [selectedDay.id]);

  const openWeightModal = () => {
    if (isFeatureLocked || isSelectedFuture) return;
    setWeightInput(latestWeightKg ? String(latestWeightKg) : "");
    setWaistInput("");
    setWeightModalOpen(true);
  };

  const handleSaveWeightModal = async () => {
    if (weightBusy || isFeatureLocked) return;
    const w = Number(weightInput);
    if (!Number.isFinite(w) || w < 20 || w > 300) return;
    const parsedWaist = waistInput.trim() ? Number(waistInput) : null;
    const validWaist =
      parsedWaist !== null && Number.isFinite(parsedWaist) && parsedWaist >= 40 && parsedWaist <= 200
        ? parsedWaist
        : null;

    setWeightBusy(true);
    try {
      const ok = await props.onLogSelfBodyWeight?.(w, validWaist);
      if (ok !== false) {
        setWeightModalOpen(false);
      }
    } finally {
      setWeightBusy(false);
    }
  };

  const todayFocusTitle =
    selectedDay.title?.trim() ||
    (selectedDay.dayType === "TRAINING_DAY"
      ? isId
        ? "Latihan Terjadwal & Pemulihan Aktif"
        : "Scheduled Training & Active Conditioning"
      : selectedDay.dayType === "REST_DAY"
        ? isId
          ? "Pemulihan Tubuh, Tidur & Nutrisi"
          : "Full Body Recovery, Sleep & Nutrition"
        : isId
          ? "Sesi Komunitas & Evaluasi Bersama"
          : "Community Session & Cohort Check-In");

  const handleOpenGroupChat = () => {
    if (props.onOpenCommunity) {
      props.onOpenCommunity();
      return;
    }
    const groupUrl =
      props.communityLink ||
      buildConciergeWhatsAppUrl(
        isId
          ? `Halo Concierge, saya ingin bergabung ke group chat komunitas untuk: ${programTitle}`
          : `Hello Concierge, I would like to join the community group for: ${programTitle}`
      );
    if (typeof window !== "undefined") {
      window.open(groupUrl,"_blank","noopener,noreferrer");
    }
  };

  const getCoreFillIcon = (index: number): ComponentType<FillIconProps> => {
    if (index === 0) return FillMoonIcon;
    if (index === 1) {
      if (selectedDay.dayType === "REST_DAY") return FillHeartIcon;
      if (selectedDay.dayType !== "TRAINING_DAY") return FillUsersIcon;
      return FillDumbbellIcon;
    }
    if (index === 2) return FillUtensilsIcon;
    return FillDropletIcon;
  };

  const getCustomFillIcon = (ct: ProgramDayCustomTaskDTO): ComponentType<FillIconProps> => {
    const titleLower = ct.title.toLowerCase();
    if (
      titleLower.includes("intro") ||
      titleLower.includes("final") ||
      titleLower.includes("sambutan") ||
      titleLower.includes("penutup") ||
      ct.fields.some((f) => f.key === "videoUrl" || f.key === "videoWatched")
    ) {
      return FillPlayIcon;
    }
    switch (ct.taskType) {
      case "MEASUREMENT":
        return FillScaleIcon;
      case "BENCHMARK":
        return FillTargetIcon;
      case "CHECKLIST":
        return FillChecklistIcon;
      case "MEDIA_UPLOAD":
        return FillCameraIcon;
      default:
        return FillSparkleIcon;
    }
  };

  const getCoreValueParts = (index: number): { num: string; unit?: string; num2?: string; unit2?: string } => {
    if (index === 0) {
      if ((selectedDone[0] || loggedSleepMinutes > 0) && loggedSleepMinutes > 0) {
        const hrs = Math.floor(loggedSleepMinutes / 60);
        const mins = loggedSleepMinutes % 60;
        return { num: String(hrs), unit: "h", num2: String(mins), unit2: "m" };
      }
      return { num: "0", unit: "h", num2: "0", unit2: "m" };
    }
    if (index === 1) {
      return { num: selectedDone[1] ? "1" : "0", unit: "done" };
    }
    if (index === 2) {
      const val = (selectedDone[2] || loggedCalories > 0) && loggedCalories > 0 ? loggedCalories : 0;
      return { num: val.toLocaleString("en-US"), unit: "kcal" };
    }
    const ml = (selectedDone[3] || loggedWaterMl > 0) && loggedWaterMl > 0 ? loggedWaterMl : 0;
    return { num: ml.toLocaleString("en-US"), unit: "ml" };
  };

  const getCoreDurationLabel = (index: number): string => {
    const p = getCoreValueParts(index);
    if (p.num2 !== undefined && p.unit2) {
      return `${p.num}${p.unit ||""} ${p.num2}${p.unit2}`;
    }
    return p.unit ? `${p.num} ${p.unit}` : p.num;
  };

  const getCustomDurationLabel = (ct: ProgramDayCustomTaskDTO): string => {
    const titleLower = ct.title.toLowerCase();
    if (
      titleLower.includes("intro") ||
      titleLower.includes("final") ||
      titleLower.includes("sambutan") ||
      titleLower.includes("penutup") ||
      ct.fields.some((f) => f.key === "videoUrl" || f.key === "videoWatched")
    ) {
      return "3 min";
    }
    switch (ct.taskType) {
      case "MEASUREMENT":
        return "2 min";
      case "BENCHMARK":
        return "5 min";
      case "MEDIA_UPLOAD":
        return "2 min";
      default:
        return "1 min";
    }
  };

  type MeterTone = HabitMeterTone;
  type TileIndicator = HabitTileIndicator;

  interface DailyTaskTile {
    key: string;
    title: string;
    durationLabel: string;
    valueParts?: HabitValueParts;
    isDone: boolean;
    isOptional?: boolean;
    Icon: ComponentType<FillIconProps>;
    onOpen: (rect?: OriginRect | null) => void;
    disabled: boolean;
    meter?: TileIndicator;
  }

  const [bodyGoalId, setBodyGoalId] = useState<string>(() => {
    if (typeof window === "undefined") return "ideal";
    return localStorage.getItem("zera-body-goal-id") ||"ideal";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncGoal = () => {
      setBodyGoalId(localStorage.getItem("zera-body-goal-id") ||"ideal");
    };
    window.addEventListener("zera-body-goal-change", syncGoal);
    window.addEventListener("storage", syncGoal);
    return () => {
      window.removeEventListener("zera-body-goal-change", syncGoal);
      window.removeEventListener("storage", syncGoal);
    };
  }, []);

  const getCoreMeter = (index: number): TileIndicator | undefined => {
    if (index === 0) {
      if (loggedSleepMinutes <= 0) {
        return { mode: "zone", zone: "none", needlePos: 0, tone: "muted" };
      }
      const optimalMin = bodyGoalId === "bulking" ? 450 : 420;
      if (loggedSleepMinutes < 360) {
        const ratio = Math.max(0.06, Math.min(0.24, (loggedSleepMinutes / 360) * 0.24));
        return { mode: "zone", zone: "under", needlePos: ratio, tone: "red" };
      }
      if (loggedSleepMinutes < optimalMin) {
        return { mode: "zone", zone: "under", needlePos: 0.3, tone: "orange" };
      }
      if (loggedSleepMinutes <= 540) {
        return { mode: "zone", zone: "ideal", needlePos: 0.5, tone: "green" };
      }
      if (loggedSleepMinutes <= 660) {
        return { mode: "zone", zone: "over", needlePos: 0.72, tone: "orange" };
      }
      return { mode: "zone", zone: "over", needlePos: 0.92, tone: "red" };
    }
    if (index === 2) {
      const kcal = loggedCalories;
      if (kcal <= 0) return { mode: "zone", zone: "none", needlePos: 0, tone: "muted" };
      const minOpt = bodyGoalId === "cutting" ? 1400 : bodyGoalId === "bulking" ? 2300 : 1700;
      const maxOpt = bodyGoalId === "cutting" ? 1850 : bodyGoalId === "bulking" ? 2800 : 2250;
      const minLow = Math.round(minOpt * 0.65);

      if (kcal > maxOpt + 300) {
        return { mode: "zone", zone: "over", needlePos: 0.92, tone: "red" };
      }
      if (kcal > maxOpt) {
        return { mode: "zone", zone: "over", needlePos: 0.72, tone: "orange" };
      }
      if (kcal >= minOpt) {
        return { mode: "zone", zone: "ideal", needlePos: 0.5, tone: "green" };
      }
      if (kcal >= minLow) {
        return { mode: "zone", zone: "under", needlePos: 0.3, tone: "orange" };
      }
      return { mode: "zone", zone: "under", needlePos: 0.12, tone: "red" };
    }
    if (index === 3) {
      const ml = loggedWaterMl;
      if (ml <= 0) return { mode: "progress", pct: 0, tone: "muted" };
      if (ml > 5000) {
        return { mode: "progress", pct: 100, tone: "red", overLabel: "OVER" };
      }
      const waterTarget =
        latestWeightKg && latestWeightKg > 20
          ? Math.max(1800, Math.min(3500, Math.round(latestWeightKg * 33)))
          : 2000;
      const pct = Math.min(100, Math.max(4, Math.round((ml / waterTarget) * 100)));
      const tone: MeterTone = pct >= 85 ? "green" : pct >= 50 ? "orange" : "red";
      return { mode: "progress", pct, tone };
    }
    return undefined;
  };

  const getStepsMeter = (): TileIndicator => {
    if (!stepsDone || steps <= 0) return { mode: "progress", pct: 0, tone: "muted" };
    const stepsTarget =
      bodyGoalId === "cutting" ? 10000 : bodyGoalId === "bulking" ? 6500 : 8000;
    const pct = Math.min(100, Math.max(4, Math.round((steps / stepsTarget) * 100)));
    const tone: MeterTone = pct >= 85 ? "green" : pct >= 50 ? "orange" : "red";
    return { mode: "progress", pct, tone };
  };

  const taskTiles: DailyTaskTile[] = [
    ...activeCoreTaskEntries.map(({ t, index }) => {
      const isDone = isCoreDone(index);
      return {
        key: `core-${t.title}`,
        title: t.title,
        durationLabel: getCoreDurationLabel(index),
        valueParts: getCoreValueParts(index),
        isDone,
        Icon: getCoreFillIcon(index),
        disabled: isFeatureLocked || isSelectedFuture || (selectedLocked && !isSelectedPast && !isDone),
        onOpen: (rect?: OriginRect | null) => openDetail(index, rect),
        meter: getCoreMeter(index),
      };
    }),
    ...(includeStepsTile
      ? [
          {
            key: "core-daily-steps",
            title: "Steps",
            durationLabel: `${(stepsDone && steps > 0 ? steps : 0).toLocaleString("en-US")} ${isId ? "langkah" : "steps"}`,
            valueParts: {
              num: (stepsDone && steps > 0 ? steps : 0).toLocaleString("en-US"),
              unit: isId ? "langkah" : "steps",
            },
            isDone: stepsDone,
            Icon: FillFootprintsIcon,
            disabled:
              isFeatureLocked ||
              isSelectedFuture ||
              (selectedLocked && !isSelectedPast && !stepsDone),
            onOpen: (rect?: OriginRect | null) => openStepsModal(rect),
            meter: getStepsMeter(),
          },
        ]
      : []),
    ...(isStandalone
      ? []
      : customTasksList.map((ct) => {
          const isDone = Boolean(ct.submission);
          return {
            key: `custom-${ct.id}`,
            title: ct.title,
            durationLabel: getCustomDurationLabel(ct),
            isDone,
            Icon: getCustomFillIcon(ct),
            disabled: isFeatureLocked || isSelectedFuture || (selectedLocked && !isDone),
            onOpen: () => {
              if (isFeatureLocked) return;
              setOpenCustomTaskId(ct.id);
            },
          };
        })),
  ];

  interface ProgramUnlockedTaskItem {
    key: string;
    dayId: string;
    dayNumber: number;
    title: string;
    dateLabel: string;
    isDone: boolean;
    isPastSkipped: boolean;
    Icon: ComponentType<FillIconProps>;
    onOpen: () => void;
  }

  const formatProgramTaskDate = (unlockDate: string | undefined, dayNumber: number): string => {
    if (unlockDate) {
      const parsed = new Date(unlockDate);
      if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat(isId ? "id-ID" : "en-GB", {
          day: "numeric",
          month: "short",
          timeZone: "Asia/Jakarta",
        }).format(parsed);
      }
    }
    return isId ? `Hari ${dayNumber}` : `Day ${dayNumber}`;
  };

  const buildProgramTasksForDay = (dItem: typeof day): ProgramUnlockedTaskItem[] => {
    const isTodayItem = dItem.id === day.id;
    const dTasks = getTasksForDay(dItem.dayType);
    const coreTask = dTasks[1];
    const dDoneArr = isTodayItem
      ? done
      : deriveDayDone(dItem, deriveDayActivities(dItem), deriveDayChecks(dItem));
    const coreDone = Boolean(dDoneArr[1]);
    const isPastItem = !isAnytime && !isTodayItem && (dItem.isPast2359 || dItem.dayNumber < day.dayNumber);
    const coreIcon: ComponentType<FillIconProps> =
      dItem.dayType === "REST_DAY"
        ? FillHeartIcon
        : dItem.dayType !== "TRAINING_DAY"
          ? FillUsersIcon
          : FillDumbbellIcon;
    const dateLabel = formatProgramTaskDate(dItem.unlockDate, dItem.dayNumber);

    const items: ProgramUnlockedTaskItem[] = [];
    if (coreTask) {
      items.push({
        key: `prog-${dItem.id}-core`,
        dayId: dItem.id,
        dayNumber: dItem.dayNumber,
        title: coreTask.title,
        dateLabel,
        isDone: coreDone,
        isPastSkipped: isPastItem && !coreDone,
        Icon: coreIcon,
        onOpen: () => {
          if (isFeatureLocked) return;
          selectProgramDay(dItem.id);
          setStep(1);
          setDetailOpen(true);
        },
      });
    }

    for (const ct of dItem.customTasks || []) {
      const ctDone = Boolean(ct.submission);
      items.push({
        key: `prog-${dItem.id}-custom-${ct.id}`,
        dayId: dItem.id,
        dayNumber: dItem.dayNumber,
        title: ct.title,
        dateLabel,
        isDone: ctDone,
        isPastSkipped: isPastItem && !ctDone,
        Icon: getCustomFillIcon(ct),
        onOpen: () => {
          if (isFeatureLocked) return;
          selectProgramDay(dItem.id);
          setOpenCustomTaskId(ct.id);
        },
      });
    }

    return items;
  };

  const unlockedProgramDays = isProgramOnly
    ? programDays.filter((dItem) =>
        isAnytime ? true : Boolean(dItem.isCalendarUnlocked) || dItem.id === day.id
      )
    : [];
  const todayProgramTasks = isProgramOnly ? buildProgramTasksForDay(day) : [];
  const otherUnlockedProgramTasks = isProgramOnly
    ? unlockedProgramDays
        .filter((dItem) => dItem.id !== day.id)
        .flatMap((dItem) => buildProgramTasksForDay(dItem))
    : [];

  const promptNextTaskAfterSave = (justCompletedKey: string | null) => {
    if (!justCompletedKey || isFeatureLocked || isSelectedFuture) return;
    const remainingTiles = taskTiles.filter(
      (t) => !t.isDone && !t.disabled && t.key !== justCompletedKey
    );
    if (remainingTiles.length > 0) {
      const nextTile = remainingTiles[0];
      setNextTaskPrompt({
        title: nextTile.title,
        subtitle: nextTile.durationLabel,
        remainingCount: remainingTiles.length,
        Icon: nextTile.Icon,
        onContinue: () => {
          setNextTaskPrompt(null);
          nextTile.onOpen();
        },
      });
      return;
    }

    if (isStandalone && props.nextPendingProgram && props.onOpenProgramTask) {
      const prog = props.nextPendingProgram;
      setNextTaskPrompt({
        title: prog.taskTitle,
        subtitle: prog.title,
        remainingCount: 1,
        Icon: FillDumbbellIcon,
        onContinue: () => {
          setNextTaskPrompt(null);
          props.onOpenProgramTask?.(prog.programId);
        },
      });
    }
  };

  const handleFinishTask = (completedNow = true) => {
    // Water task (step === 3) reflects live waterMl > 0 from parent props so resetting to 0 ml never shows done
    if (!selectedLocked && isSelectedToday && step !== 3 && completedNow) {
      markDone(step);
    }
    const completedKey = completedNow ? `core-${currentTask.title}` : null;
    setDetailOpen(false);
    promptNextTaskAfterSave(completedKey);
  };

  const handleSaveStepsModal = async () => {
    if (stepsBusy) return;
    if (!selectedLocked || isAnytime) {
      if (parsedDraftSteps < 0 || parsedDraftSteps > 100000) {
        setStepsError("Please enter a valid step count between 0 and 100,000.");
        return;
      }
      setStepsError(null);
      setStepsBusy(true);
      try {
        const ok = await props.onSaveSteps?.(parsedDraftSteps, selectedDay.id);
        if (ok === false) return;
      } catch {
        setStepsError("Could not save steps. Please try again.");
        return;
      } finally {
        setStepsBusy(false);
      }
    }
    setStepsModalOpen(false);
    if (parsedDraftSteps > 0) {
      promptNextTaskAfterSave("core-daily-steps");
    }
  };

  return (
    <section className="w-full space-y-3 sm:space-y-4">
      <InfoPopupModal
        open={showDailyTasksInfo}
        title="Daily Tasks & Schedule"
        subtitle={
          isAnytime
            ? "Flexible · Anytime Access"
            : `${todayDateStr} • ${resetCountdown}`
        }
        onClose={() => setShowDailyTasksInfo(false)}
      >
        <p className="font-semibold text-zinc-950 dark:text-white">
          About Daily Tasks &amp; Reset Schedule:
        </p>
        <ul className="space-y-1.5 text-[11px] leading-relaxed list-disc list-inside text-zinc-600 dark:text-zinc-400">
          <li>
            <strong className="text-zinc-900 dark:text-white">Task Cadence:</strong>{" "}
            Complete every scheduled task for the day: sleep tracking, daily activity,
            meal control, water intake, and any assigned coach checkpoints.
          </li>
          <li>
            <strong className="text-zinc-900 dark:text-white">Daily Reset:</strong> Active
            tasks reset every night at 00:00 WIB (UTC+7). Complete submissions before the
            23:59 WIB cutoff.
          </li>
          <li>
            <strong className="text-zinc-900 dark:text-white">
              Automatic Skip Status:
            </strong>{" "}
            Any task left incomplete at the end of the day automatically becomes Skipped
            after 23:59 WIB.
          </li>
          <li>
            <strong className="text-zinc-900 dark:text-white">Day Navigation:</strong>{" "}
            Tap the date on the program banner to open the calendar and select any day.
          </li>
        </ul>
      </InfoPopupModal>

      {/* Today's Focus Widget (legacy fallback only; Program Banner displays it in Program Detail) */}
      {!isStandalone && !isProgramOnly && (
        <div className="w-full glass-widget dark:bg-white/[0.04] p-4 sm:p-5 border border-zinc-200/50 dark:border-white/5 space-y-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-zinc-900 dark:text-white shrink-0 flex items-center">
              <FillSparkleIcon className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-semibold text-zinc-950 dark:text-white truncate leading-normal py-[1px]">
              {isId ? "Fokus Hari Ini" : "Today's Focus"}
            </span>
          </div>

          <p className="text-sm sm:text-base font-semibold text-zinc-950 dark:text-white leading-snug">
            {todayFocusTitle}
          </p>
        </div>
      )}

      {/* Standalone Streak & Tasks Row (Side-by-Side below Wellness Score, no bars) */}
      {!isProgramOnly && (
        <div className="w-full grid grid-cols-2 gap-3 sm:gap-4">
          <div className="glass-widget glass-widget-info w-full p-4 space-y-2 min-w-0">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] truncate leading-none">
              STREAK
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                {props.streakDays ?? 0}
              </span>
              <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                {isId ? "Hari" : (props.streakDays ?? 0) === 1 ? "Day" : "Days"}
              </span>
            </div>
          </div>

          <div className="glass-widget glass-widget-info w-full p-4 space-y-2 min-w-0">
            <span className="block text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] truncate leading-none">
              TASKS
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                {completedTasks}
              </span>
              <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] tabular-nums leading-none">
                / {totalTasks}
              </span>
            </div>
          </div>
        </div>
      )}

      {isProgramOnly ? (
        <div className="w-full space-y-6">
          {/* Separated Today's Tasks Section (2-Column Habit Card Style) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-xs font-geometric font-semibold uppercase tracking-[0.08em] text-zinc-950 dark:text-white">
                {isId ? `Hari Ini · Hari ${day.dayNumber}` : `Today · Day ${day.dayNumber}`}
              </span>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                {todayProgramTasks.filter((t) => t.isDone).length}/{todayProgramTasks.length}
              </span>
            </div>

            <ol className="w-full grid grid-cols-2 gap-3 sm:gap-4">
              {todayProgramTasks.map((item) => {
                const isPending = !item.isDone && !item.isPastSkipped;
                return (
                  <li key={item.key} className="w-full">
                    <button
                      type="button"
                      disabled={isFeatureLocked}
                      onClick={item.onOpen}
                      aria-label={`Day ${item.dayNumber}: ${item.title} (${item.dateLabel})`}
                      className={`group relative w-full h-full min-h-[88px] p-4 flex flex-col justify-between text-left transition cursor-pointer disabled:cursor-default active:scale-[0.98] ${
                        item.isDone
                          ? "glass-widget opacity-75"
                          : "glass-widget hover:opacity-95"
                      }`}
                    >
                      {isPending && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 right-0 w-3 h-3 bg-[var(--semantic-red-dot)]"
                          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
                        />
                      )}
                      <div className="w-full flex items-center justify-end min-h-[16px]">
                        {item.isDone && (
                          <span
                            aria-label="Completed"
                            className="semantic-badge-box w-4 h-4 bg-[var(--semantic-green)] text-white flex items-center justify-center"
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <div className="pt-2 w-full min-w-0 space-y-0.5">
                        <span className="block text-sm font-semibold text-zinc-950 dark:text-white leading-normal truncate w-full">
                          {item.title}
                        </span>
                        <span className="block text-[11px] font-mono text-zinc-500 dark:text-zinc-400 leading-normal truncate">
                          {item.dateLabel}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Separated Unlocked Program Tasks (Day 1 to End, 2-Column Habit Card Style) */}
          {otherUnlockedProgramTasks.length > 0 ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-xs font-geometric font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  {isId ? "Tugas Terbuka Lainnya (Hari 1 – Akhir)" : "Unlocked Tasks (Day 1 – End)"}
                </span>
                <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                  {otherUnlockedProgramTasks.filter((t) => t.isDone).length}/{otherUnlockedProgramTasks.length}
                </span>
              </div>

              <ol className="w-full grid grid-cols-2 gap-3 sm:gap-4">
                {otherUnlockedProgramTasks.map((item) => {
                  const isPending = !item.isDone && !item.isPastSkipped;
                  return (
                    <li key={item.key} className="w-full">
                      <button
                        type="button"
                        disabled={isFeatureLocked}
                        onClick={item.onOpen}
                        aria-label={`Day ${item.dayNumber}: ${item.title} (${item.dateLabel})`}
                        className={`group relative w-full h-full min-h-[88px] p-4 flex flex-col justify-between text-left transition cursor-pointer disabled:cursor-default active:scale-[0.98] ${
                          item.isDone
                            ? "glass-widget opacity-75"
                            : item.isPastSkipped
                              ? "glass-widget opacity-80 hover:opacity-95"
                              : "glass-widget hover:opacity-95"
                        }`}
                      >
                        {isPending && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 right-0 w-3 h-3 bg-[var(--semantic-red-dot)]"
                            style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
                          />
                        )}
                        <div className="w-full flex items-center justify-between gap-2 min-h-[16px]">
                          {item.isPastSkipped ? (
                            <span className="text-[10px] font-mono font-medium text-zinc-500 dark:text-zinc-400">
                              {isId ? "Terlewat" : "Missed"}
                            </span>
                          ) : (
                            <span />
                          )}
                          {item.isDone && (
                            <span
                              aria-label="Completed"
                              className="semantic-badge-box w-4 h-4 bg-[var(--semantic-green)] text-white flex items-center justify-center"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="pt-2 w-full min-w-0 space-y-0.5">
                          <span className="block text-sm font-semibold text-zinc-950 dark:text-white leading-normal truncate w-full">
                            {item.title}
                          </span>
                          <span className="block text-[11px] font-mono text-zinc-500 dark:text-zinc-400 leading-normal truncate">
                            {item.dateLabel}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 px-1 pt-1">
              {isId
                ? "Tugas hari berikutnya akan terbuka otomatis setiap hari pukul 00:00 WIB."
                : "Subsequent program tasks unlock automatically each day at 00:00 WIB."}
            </p>
          )}
        </div>
      ) : (
        /* Home Standalone Habits: Sleep (full) -> Water & Steps (2-col) -> Calorie (full) */
        (() => {
          const renderHabitTile = (tile: DailyTaskTile) => {
            const isPending = !tile.isDone && !tile.isOptional && !isSelectedFuture;
            return (
              <button
                key={tile.key}
                type="button"
                disabled={tile.disabled}
                onClick={(e) => tile.onOpen(captureRect(e.currentTarget))}
                aria-label={tile.title}
                className={`group relative w-full h-full min-h-[84px] p-4 flex flex-col justify-between gap-2.5 text-left transition cursor-pointer disabled:cursor-default ${
                  tile.isDone
                    ? "glass-widget glass-widget-action"
                    : "glass-widget glass-widget-action hover:opacity-95"
                } ${isSelectedFuture ? "opacity-65" : ""}`}
              >
                {isPending && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 w-3 h-3 bg-[var(--semantic-red-dot)]"
                    style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
                  />
                )}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-[10px] font-geometric font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] leading-none truncate">
                    {tile.title}
                  </span>
                  {isSelectedFuture ? (
                    <FillLockIcon className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
                  ) : !tile.meter && tile.isDone ? (
                    <span
                      aria-label="Completed"
                      className="semantic-badge-box w-4 h-4 bg-[var(--semantic-green)] text-white flex items-center justify-center shrink-0"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : null}
                </div>

                <div
                  className={
                    tile.meter?.mode === "zone" && !isSelectedFuture
                      ? "flex items-end justify-between gap-4 min-w-0"
                      : "min-w-0"
                  }
                >
                  <div className={`min-w-0 transition-opacity ${isPending ? "opacity-55" : "opacity-100"}`}>
                    {tile.valueParts ? (
                      <div className="flex items-baseline gap-1 flex-wrap leading-none">
                        <span className="inline-flex items-baseline gap-0.5">
                          <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                            {tile.valueParts.num}
                          </span>
                          {tile.valueParts.unit && (
                            <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                              {tile.valueParts.unit}
                            </span>
                          )}
                        </span>
                        {tile.valueParts.num2 !== undefined && (
                          <span className="inline-flex items-baseline gap-0.5">
                            <span className="text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none">
                              {tile.valueParts.num2}
                            </span>
                            {tile.valueParts.unit2 && (
                              <span className="text-[11px] font-geometric font-medium text-[var(--ink-muted)] leading-none">
                                {tile.valueParts.unit2}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="block text-2xl sm:text-[26px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums leading-none truncate">
                        {tile.durationLabel}
                      </span>
                    )}
                  </div>

                  {tile.meter?.mode === "zone" && !isSelectedFuture && (
                    <HabitZoneTickGauge
                      zone={tile.meter.zone}
                      needlePos={tile.meter.needlePos}
                      tone={tile.meter.tone}
                    />
                  )}
                </div>

                {tile.meter?.mode === "progress" && !isSelectedFuture ? (
                  <div className="pt-0.5">
                    <HabitProgressTickGauge
                      pct={tile.meter.pct}
                      tone={tile.meter.tone}
                    />
                  </div>
                ) : null}
              </button>
            );
          };

          const sleepTile = taskTiles.find((t) => t.title.toUpperCase() === "SLEEP");
          const waterTile = taskTiles.find((t) => t.title.toUpperCase() === "WATER");
          const stepsTile = taskTiles.find((t) => t.key === "core-daily-steps");
          const calorieTile = taskTiles.find((t) => t.title.toUpperCase() === "CALORIE");
          const placedKeys = new Set(
            [sleepTile, waterTile, stepsTile, calorieTile]
              .filter(Boolean)
              .map((t) => t!.key)
          );
          const otherTiles = taskTiles.filter((t) => !placedKeys.has(t.key));

          return (
            <div className="w-full space-y-3 sm:space-y-4">
              {calorieTile && <div className="w-full">{renderHabitTile(calorieTile)}</div>}

              {(waterTile || stepsTile) && (
                <div className="w-full grid grid-cols-2 gap-3 sm:gap-4">
                  {waterTile && renderHabitTile(waterTile)}
                  {stepsTile && renderHabitTile(stepsTile)}
                </div>
              )}

              {sleepTile && <div className="w-full">{renderHabitTile(sleepTile)}</div>}

              {otherTiles.length > 0 && (
                <ol className="w-full grid grid-cols-2 gap-3 sm:gap-4">
                  {otherTiles.map((tile) => (
                    <li key={tile.key} className="w-full">
                      {renderHabitTile(tile)}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })()
      )}

      {/* Community Group Chat Widget (moved to Info tab in Program Detail) */}
      {!isStandalone && !isProgramOnly && (
        <div className="w-full glass-widget dark:bg-white/[0.04] p-4 sm:p-5 border border-zinc-200/50 dark:border-white/5 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-zinc-900 dark:text-white shrink-0 flex items-center">
                <Users className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold text-zinc-950 dark:text-white truncate leading-normal py-[1px]">
                {isId ? "Grup Komunitas Cohort" : "Cohort Community Chat"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed truncate">
              {isId
                ? "Diskusi dan berbagi progres bersama sesama anggota cohort."
                : "Chat and share progress with fellow cohort members."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenGroupChat}
            className="px-3.5 py-2 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold shrink-0 hover:opacity-90 active:scale-95 transition cursor-pointer shadow-xs inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{isId ? "Buka Group Chat" : "Group Chat"}</span>
          </button>
        </div>
      )}

      {/* Custom Coach Task Modal Host (opened directly when tapping custom task tiles) */}
      {customTasksList.length > 0 && openCustomTaskId !== null && (
        <CustomTaskSection
          programDayId={selectedDay.id}
          customTasks={customTasksList}
          locked={selectedLocked}
          isFuture={isSelectedFuture}
          modalOnly
          externalOpenTaskId={openCustomTaskId}
          onExternalModalClose={() => setOpenCustomTaskId(null)}
          onModalBack={isProgramOnly ? () => props.onBackToHome?.() : undefined}
          onSubmitted={(customTaskId, submission, dayCompleted) => {
            props.onCustomTaskSubmitted?.(selectedDay.id, customTaskId, submission, dayCompleted);
            promptNextTaskAfterSave(`custom-${customTaskId}`);
          }}
        />
      )}

        {detailOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <SwipeableDetailPage
            originRect={detailOriginRect}
            onClose={() => {
              setDetailOpen(false);
              setDetailOriginRect(null);
              if (isProgramOnly) {
                props.onBackToHome?.();
              }
            }}
            className="fixed inset-0 z-[80] h-[100dvh] w-full bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 overflow-hidden"
          >
            <TaskForm
              key={`${selectedDay.id}-${step}`}
              day={selectedDay}
              locked={selectedLocked}
              isPast={isSelectedPast}
              taskTitle={currentTask.title}
              isTaskDone={selectedDone[step]}
              activities={selectedActivities}
              checks={selectedChecks}
              step={step}
              heroSummary={
                step === 0 || step === 2 || step === 3
                  ? {
                      title: currentTask.title,
                      valueParts: getCoreValueParts(step),
                      meter: getCoreMeter(step),
                    }
                  : null
              }
              onFinish={handleFinishTask}
              onClose={() => {
                setDetailOpen(false);
                setDetailOriginRect(null);
                if (isProgramOnly) {
                  props.onBackToHome?.();
                }
              }}
              props={props}
            />
          </SwipeableDetailPage>,
          getModalPortalRoot()
        )}

      {(stepsModalOpen || weightModalOpen || Boolean(nextTaskPrompt)) && (
        <DailyQuickModals
          isId={isId}
          selectedLocked={selectedLocked}
          isAnytime={isAnytime}
          stepsModalOpen={stepsModalOpen}
          stepsOriginRect={detailOriginRect}
          stepsHeroSummary={{
            title: "Steps",
            valueParts: {
              num: (stepsDone && steps > 0 ? steps : 0).toLocaleString("en-US"),
              unit: isId ? "langkah" : "steps",
            },
            meter: getStepsMeter(),
          }}
          onCloseStepsModal={() => {
            setStepsModalOpen(false);
            setDetailOriginRect(null);
          }}
          stepsInput={stepsInput}
          setStepsInput={setStepsInput}
          stepsError={stepsError}
          setStepsError={setStepsError}
          parsedDraftSteps={parsedDraftSteps}
          stepsBusy={stepsBusy}
          onSaveStepsModal={handleSaveStepsModal}
          weightModalOpen={weightModalOpen}
          onCloseWeightModal={() => setWeightModalOpen(false)}
          weightInput={weightInput}
          setWeightInput={setWeightInput}
          waistInput={waistInput}
          setWaistInput={setWaistInput}
          weightBusy={weightBusy}
          latestWeightKg={props.latestWeightKg ?? null}
          onSaveWeightModal={handleSaveWeightModal}
          nextTaskPrompt={nextTaskPrompt}
          onDismissNextTaskPrompt={() => setNextTaskPrompt(null)}
        />
      )}
    </section>
  );
}
