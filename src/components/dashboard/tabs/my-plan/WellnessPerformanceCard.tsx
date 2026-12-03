"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import {
  STEPS_AVG_MIN,
  STEPS_GOOD_MIN,
  STEPS_TARGET_DAILY,
  WATER_TARGET_ML,
  buildCalorieTargetBands,
  computeDailyCaloriesSummary,
  computeMacroCalorieSplit,
  computePersonalizedCalorieTarget,
  computeTrainingDayRatio,
  rateNetCalories,
  ratePercentageScore,
  rateSleepMinutes,
  rateStepsCount,
  rateWaterMl,
  rateWeeklyWeightChangeKg,
  type MetricRating,
} from "@/wellness/utils/wellness-metrics";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { HeaderBackButton, getModalPortalRoot } from "../shared";
import type { BodyMetricPoint } from "../BodyProgressWidget";
import {
  FillDropletIcon,
  FillDumbbellIcon,
  FillFlameIcon,
  FillFootprintsIcon,
  FillMoonIcon,
  FillScaleIcon,
  FillUtensilsIcon,
} from "../sharedFillIcons";
import {
  calcSleepMins,
  formatSleepHours,
  splitActivities,
  type PlanDay,
} from "./myPlanUtils";
import { WeightWidget } from "./metrics/WeightWidget";
import { StepsWidget } from "./metrics/StepsWidget";
import { CaloriesWidget } from "./metrics/CaloriesWidget";
import { HydrationWidget } from "./metrics/HydrationWidget";
import { TrainingWidget, getTrainingDayStatus } from "./metrics/TrainingWidget";
import { SleepWidget } from "./metrics/SleepWidget";
import { MacrosWidget } from "./metrics/MacrosWidget";
import { formatMetricDate } from "./metrics/metricShared";

export { computeTrainingDayRatio };

// ─── Main Component ───────────────────────────────────────────────────────────
export function WellnessPerformanceCard({
  days,
  globalMonthlyDays,
  currentDayNumber,
  selectedDateKey,
  selectedFocusDay,
  bodyMetricLogs = [],
  programId,
  userGender,
  userAge,
}: {
  days: PlanDay[];
  globalMonthlyDays?: PlanDay[];
  currentDayNumber: number;
  selectedDateKey?: string;
  selectedFocusDay?: PlanDay | null;
  bodyMetricLogs?: BodyMetricPoint[];
  programId?: string;
  userGender?: string | null;
  userAge?: number | null;
}) {
  const [mountNowMs] = useState(() => Date.now());
  const { locale } = useLocale();
  const isId = locale === "id";
  const [selectedMetricDetail, setSelectedMetricDetail] = useState<
    "weight" | "steps" | "calories" | "water" | "training" | "sleep" | "macros" | null
  >(null);

  useEffect(() => {
    if (!selectedMetricDetail || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedMetricDetail(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedMetricDetail]);
  const useGlobalMonth = Boolean(globalMonthlyDays && globalMonthlyDays.length > 0);
  const sourceDays = useGlobalMonth ? globalMonthlyDays! : days;
  const sorted = [...sourceDays].sort((a, b) => a.dayNumber - b.dayNumber);
  const todayDayNum = useGlobalMonth
    ? sorted[sorted.length - 1]?.dayNumber || 30
    : currentDayNumber && currentDayNumber > 0
      ? currentDayNumber
      : 1;

  // Daily widgets (/ day) follow the date selected on the Home 5-date strip,
  // while monthly widgets (/ mo) stay anchored to the rolling 30-day window up to todayDayNum.
  const resolvedFocusDay =
    useGlobalMonth && selectedDateKey
      ? sorted.find((d) => d.wibDateKey === selectedDateKey) ??
        selectedFocusDay ??
        sorted[sorted.length - 1]
      : sorted.find((d) => d.dayNumber === todayDayNum);
  const focusDayNum = resolvedFocusDay?.dayNumber ?? todayDayNum;
  const dailyWidgetDays =
    resolvedFocusDay && !sorted.some((d) => d.dayNumber === resolvedFocusDay.dayNumber)
      ? [resolvedFocusDay, ...sorted].sort((a, b) => a.dayNumber - b.dayNumber)
      : sorted;

  // Personalized Mifflin-St Jeor calorie target from chronologically latest weight & height + user profile
  const sortedBodyLogsDesc = [...bodyMetricLogs].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );
  const latestWeightLog = sortedBodyLogsDesc.find(
    (l) => typeof l.weightKg === "number" && l.weightKg > 20 && l.weightKg < 300
  );
  const latestHeightLog = sortedBodyLogsDesc.find(
    (l) => typeof l.heightCm === "number" && l.heightCm > 100 && l.heightCm < 240
  );
  const calorieTarget = computePersonalizedCalorieTarget({
    gender: userGender,
    age: userAge,
    weightKg: latestWeightLog?.weightKg ?? null,
    heightCm: latestHeightLog?.heightCm ?? null,
  });

  // ── 1. Sleep Stats & Delta (New Average − Previous Average, matching Training) ─
  const validSleeps = sorted
    .filter((d) => d.dayNumber <= todayDayNum)
    .map((d) => ({
      dayNumber: d.dayNumber,
      mins: calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime),
    }))
    .filter((s) => s.mins > 0);

  let sleepDeltaMins = 0;
  if (validSleeps.length >= 2) {
    const currentAvg =
      validSleeps.reduce((acc, s) => acc + s.mins, 0) / validSleeps.length;
    const prevSlice = validSleeps.slice(0, -1);
    const prevAvg =
      prevSlice.reduce((acc, s) => acc + s.mins, 0) / prevSlice.length;
    sleepDeltaMins = Math.round(currentAvg - prevAvg);
  }

  // ── 2. Training Stats (Continuous ratio; No Morning Penalty on unlogged active today) ──
  const allTrainingUpToToday = sorted.filter(
    (d) => d.dayType === "TRAINING_DAY" && d.dayNumber <= todayDayNum
  );
  const closedTrainingDays = allTrainingUpToToday.filter(
    (d) => d.dayNumber < todayDayNum || d.isPast2359
  );
  const todayTrainingDay = allTrainingUpToToday.find(
    (d) => d.dayNumber === todayDayNum && !d.isPast2359
  );
  const trainingEvalDays =
    todayTrainingDay &&
    (computeTrainingDayRatio(todayTrainingDay) > 0 || closedTrainingDays.length === 0)
      ? [...closedTrainingDays, todayTrainingDay]
      : closedTrainingDays;
  const hasTrainingData =
    trainingEvalDays.length > 0 &&
    (closedTrainingDays.length > 0 || computeTrainingDayRatio(todayTrainingDay!) > 0);

  const computeSliceTrainingPct = (slice: PlanDay[]): number => {
    if (slice.length === 0) return 0;
    const isGlobalSlice = slice.some((d) => typeof d.globalTrainingScheduled === "number");
    if (isGlobalSlice) {
      let totalScheduled = 0;
      let totalCompleted = 0;
      for (const d of slice) {
        const sched = Math.max(0, d.globalTrainingScheduled ?? 0);
        const comp = Math.max(0, Math.min(sched, d.globalTrainingCompleted ?? 0));
        totalScheduled += sched;
        totalCompleted += comp;
      }
      return totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;
    }
    return Math.round(
      (slice.reduce((acc, d) => acc + computeTrainingDayRatio(d), 0) / slice.length) * 100
    );
  };

  const trainingPct = computeSliceTrainingPct(trainingEvalDays);

  let trainingDelta = 0;
  if (trainingEvalDays.length >= 2) {
    const prevSlice = trainingEvalDays.slice(0, -1);
    const prevPct = computeSliceTrainingPct(prevSlice);
    trainingDelta = trainingPct - prevPct;
  }

  const renderStatusPill = (r?: MetricRating) => {
    if (!r) return null;
    const cls =
      r === "good"
        ? "bg-[var(--semantic-green)] text-white"
        : r === "avg"
          ? "bg-[var(--semantic-yellow)] text-white"
          : "bg-[var(--semantic-red)] text-white";
    return (
      <span
        className={`semantic-badge-box px-2 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase ${cls}`}
      >
        {r}
      </span>
    );
  };

  const detailViewData = (() => {
    if (!selectedMetricDetail) return null;

    const elapsedDesc = [...dailyWidgetDays]
      .filter((d) => d.dayNumber <= todayDayNum)
      .sort((a, b) => b.dayNumber - a.dayNumber);

    const dayLabelOf = (d: PlanDay) =>
      formatMetricDate(d.unlockDate, d.dayNumber, todayDayNum);

    if (selectedMetricDetail === "weight") {
      const bucket = new Map<string, { recordedMs: number; weightKg: number }>();
      for (const log of bodyMetricLogs) {
        if (typeof log.weightKg === "number" && log.weightKg > 20 && log.weightKg < 300) {
          const ts = new Date(log.recordedAt).getTime();
          if (!Number.isFinite(ts)) continue;
          const key = new Date(ts + 7 * 3600 * 1000).toISOString().slice(0, 10);
          const prev = bucket.get(key);
          if (!prev || ts >= prev.recordedMs) {
            bucket.set(key, { recordedMs: ts, weightKg: Number(log.weightKg.toFixed(1)) });
          }
        }
      }
      for (const d of sorted) {
        for (const ct of d.customTasks || []) {
          const vals = ct.submission?.values;
          if (vals && typeof vals === "object") {
            const rawW =
              (vals as Record<string, unknown>).weightKg ??
              (vals as Record<string, unknown>).weight;
            const numW = Number(rawW);
            if (Number.isFinite(numW) && numW > 20 && numW < 300) {
              const ts = ct.submission?.submittedAt
                ? new Date(ct.submission.submittedAt).getTime()
                : d.unlockDate
                  ? new Date(d.unlockDate).getTime()
                  : mountNowMs;
              if (!Number.isFinite(ts)) continue;
              const key = new Date(ts + 7 * 3600 * 1000).toISOString().slice(0, 10);
              const prev = bucket.get(key);
              if (!prev || ts >= prev.recordedMs) {
                bucket.set(key, { recordedMs: ts, weightKg: Number(numW.toFixed(1)) });
              }
            }
          }
        }
      }
      const asc = Array.from(bucket.values()).sort((a, b) => a.recordedMs - b.recordedMs);
      const latest = asc.length > 0 ? asc[asc.length - 1] : null;
      let weeklyDelta: number | null = null;
      if (latest && asc.length >= 2) {
        const ref = asc[0];
        const weeks = Math.max(1, (latest.recordedMs - ref.recordedMs) / (7 * 86400000));
        weeklyDelta = Number(((latest.weightKg - ref.weightKg) / weeks).toFixed(2));
      }
      const history = [...asc].reverse().map((pt, idx, arr) => {
        const older = arr[idx + 1];
        const diff = older ? Number((pt.weightKg - older.weightKg).toFixed(1)) : null;
        const dtLabel = new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Jakarta",
        }).format(new Date(pt.recordedMs));
        return {
          key: String(pt.recordedMs),
          dateLabel: dtLabel,
          valueLabel: `${pt.weightKg.toFixed(1)} kg`,
          subLabel:
            diff === null
              ? isId
                ? "Catatan awal"
                : "Initial entry"
              : `${diff > 0 ? "+" : ""}${diff.toFixed(1)} kg`,
          rating: undefined as MetricRating | undefined,
        };
      });
      return {
        title: isId ? "Berat Badan (Weight)" : "Body Weight",
        icon: <FillScaleIcon />,
        headline: latest ? `${latest.weightKg.toFixed(1)} kg` : "—",
        rating: rateWeeklyWeightChangeKg(weeklyDelta, asc.length),
        formula: isId
          ? "Menggunakan seluruh catatan berat badan global berdasar tanggal asli. Perubahan dihitung terhadap catatan ~30 hari sebelumnya dan dinormalisasi per minggu."
          : "Aggregates all body weight entries chronologically. Delta compares against your reference ~30 days prior, normalized per week.",
        criteria: isId
          ? "GOOD: perubahan ≤ 1.0 kg/minggu · AVG: 1.1–1.5 kg/minggu · BAD: > 1.5 kg/minggu (minimal 2 catatan)"
          : "GOOD: ≤ 1.0 kg/week · AVG: 1.1–1.5 kg/week · BAD: > 1.5 kg/week (requires ≥ 2 logs)",
        history,
      };
    }

    if (selectedMetricDetail === "steps") {
      const focusDay = dailyWidgetDays.find((d) => d.dayNumber === focusDayNum);
      const curSteps = focusDay?.userProgress?.stepsCount ?? 0;
      const history = elapsedDesc
        .filter((d) => (d.userProgress?.stepsCount ?? 0) > 0)
        .map((d) => {
          const sc = d.userProgress?.stepsCount ?? 0;
          const kcal =
            d.userProgress?.stepsBurnedKcal ?? Math.round(sc * 0.04);
          return {
            key: d.id,
            dateLabel: dayLabelOf(d),
            valueLabel: `${sc.toLocaleString()} steps`,
            subLabel: `~${kcal} kcal`,
            rating: rateStepsCount(sc, true),
          };
        });
      return {
        title: isId ? "Langkah Harian (Steps)" : "Daily Steps",
        icon: <FillFootprintsIcon />,
        headline: `${curSteps.toLocaleString()} steps`,
        rating: rateStepsCount(curSteps, true),
        formula: isId
          ? `Menghitung total langkah kaki harian. Setiap 1.000 langkah membakar sekitar ~40 kcal (0.04 kcal/langkah). Target harian: ${STEPS_TARGET_DAILY.toLocaleString()} langkah.`
          : `Tracks total daily steps walked. Every 1,000 steps burns ~40 kcal (0.04 kcal/step). Daily target: ${STEPS_TARGET_DAILY.toLocaleString()} steps.`,
        criteria: `GOOD: ≥ ${STEPS_GOOD_MIN.toLocaleString()} steps · AVG: ${STEPS_AVG_MIN.toLocaleString()}–${(STEPS_GOOD_MIN - 1).toLocaleString()} steps · BAD: < ${STEPS_AVG_MIN.toLocaleString()} steps`,
        history,
      };
    }

    if (selectedMetricDetail === "calories") {
      const getCal = (d: PlanDay | undefined) => {
        const p = d?.userProgress;
        const foodKcal =
          (p?.caloriesKcal ?? 0) > 0
            ? p!.caloriesKcal!
            : extractNutritionFromMealNotes(p?.mealNotes).calories;
        return computeDailyCaloriesSummary({
          foodKcal,
          stepsCount: p?.stepsCount ?? 0,
          stepsBurnedKcal: p?.stepsBurnedKcal,
          extraWorkouts: p?.extraWorkouts ?? [],
        });
      };
      const focusSummary = getCal(dailyWidgetDays.find((d) => d.dayNumber === focusDayNum));
      const effTarget =
        focusSummary.totalBurnKcal > 0
          ? buildCalorieTargetBands(
              calorieTarget.restingTargetKcal,
              calorieTarget.restingTargetKcal,
              calorieTarget.isPersonalized
            )
          : calorieTarget;
      const history = elapsedDesc
        .map((d) => ({ d, s: getCal(d) }))
        .filter(({ s }) => s.hasFoodLogged || s.totalBurnKcal > 0)
        .map(({ d, s }) => {
          const rowTarget =
            s.totalBurnKcal > 0
              ? buildCalorieTargetBands(
                  calorieTarget.restingTargetKcal,
                  calorieTarget.restingTargetKcal,
                  calorieTarget.isPersonalized
                )
              : calorieTarget;
          return {
            key: d.id,
            dateLabel: dayLabelOf(d),
            valueLabel: `${s.netKcal.toLocaleString()} kcal`,
            subLabel: isId
              ? `Makan ${s.foodKcal.toLocaleString()} · Bakar -${s.totalBurnKcal.toLocaleString()} kcal`
              : `Food ${s.foodKcal.toLocaleString()} · Burn -${s.totalBurnKcal.toLocaleString()} kcal`,
            rating: rateNetCalories(s.netKcal, s.hasFoodLogged, rowTarget),
          };
        });
      return {
        title: isId ? "Kalori Bersih (Net Calories)" : "Net Calories",
        icon: <FillFlameIcon />,
        headline: `${focusSummary.hasFoodLogged ? focusSummary.netKcal.toLocaleString() : "0"} kcal`,
        rating: rateNetCalories(focusSummary.netKcal, focusSummary.hasFoodLogged, effTarget),
        formula: isId
          ? `Kalori makanan dikurangi pembakaran Steps (0.04 kcal/step) & olahraga tambahan. Target harian Anda: ${calorieTarget.targetKcal.toLocaleString()} kcal ${calorieTarget.isPersonalized ? "(Mifflin-St Jeor personal)" : "(standar)"}.`
          : `Food calories minus Steps burn (0.04 kcal/step) & extra workouts. Your daily target: ${calorieTarget.targetKcal.toLocaleString()} kcal ${calorieTarget.isPersonalized ? "(personalized Mifflin-St Jeor)" : "(baseline)"}.`,
        criteria: `GOOD: ${calorieTarget.goodMinKcal.toLocaleString()}–${calorieTarget.goodMaxKcal.toLocaleString()} kcal · AVG: ${calorieTarget.avgLowMinKcal.toLocaleString()}–${(calorieTarget.goodMinKcal - 1).toLocaleString()} / ${(calorieTarget.goodMaxKcal + 1).toLocaleString()}–${calorieTarget.avgHighMaxKcal.toLocaleString()} kcal`,
        history,
      };
    }

    if (selectedMetricDetail === "water") {
      const getW = (d: PlanDay | undefined) => {
        if (!d?.userProgress) return 0;
        if (d.userProgress.waterMl !== undefined) return d.userProgress.waterMl;
        return extractNutritionFromMealNotes(d.userProgress.mealNotes).waterMl;
      };
      const curMl = getW(dailyWidgetDays.find((d) => d.dayNumber === focusDayNum));
      const history = elapsedDesc
        .map((d) => ({ d, ml: getW(d) }))
        .filter(({ ml }) => ml > 0)
        .map(({ d, ml }) => ({
          key: d.id,
          dateLabel: dayLabelOf(d),
          valueLabel: `${(ml / 1000).toFixed(2)} L`,
          subLabel: `${ml.toLocaleString()} ml`,
          rating: rateWaterMl(ml, true),
        }));
      return {
        title: isId ? "Konsumsi Air (Water Intake)" : "Water Intake",
        icon: <FillDropletIcon />,
        headline: `${(curMl / 1000).toFixed(2)} L`,
        rating: rateWaterMl(curMl, true),
        formula: isId
          ? "Total volume air putih yang diminum per hari dari gelas, botol, atau ukuran custom Anda (1 visual botol = 500 ml, target penuh 2.5 L)."
          : "Total daily water volume logged from glasses, bottles, or your custom vessels (1 visual bottle = 500 ml, full target 2.5 L).",
        criteria: "GOOD: ≥ 2.0 L (2,000 ml) · AVG: 1.2–1.99 L · BAD: < 1.2 L",
        history,
      };
    }

    if (selectedMetricDetail === "training") {
      const history = [...sorted]
        .filter((d) => d.dayNumber <= todayDayNum)
        .sort((a, b) => b.dayNumber - a.dayNumber)
        .map((d) => {
          const st = getTrainingDayStatus(d, todayDayNum);
          const extraCount = d.userProgress?.extraWorkouts?.length ?? 0;
          const extraMins = (d.userProgress?.extraWorkouts ?? []).reduce(
            (acc, w) => acc + w.durationMinutes,
            0
          );
          const valLbl =
            st === "full"
              ? isId
                ? "Selesai"
                : "Completed"
              : st === "partial"
                ? "Partial"
                : st === "rest"
                  ? "Rest Day"
                  : st === "pending"
                    ? isId
                      ? "Berjalan"
                      : "Today"
                    : "Skipped";
          return {
            key: d.id,
            dateLabel: dayLabelOf(d),
            valueLabel: valLbl,
            subLabel:
              extraCount > 0
                ? `+${extraCount} extra (${extraMins} min)`
                : d.dayType === "REST_DAY"
                  ? isId
                    ? "Pemulihan terjadwal"
                    : "Scheduled recovery"
                  : isId
                    ? "Sesi program"
                    : "Program session",
            rating:
              st === "full"
                ? ("good" as const)
                : st === "partial"
                  ? ("avg" as const)
                  : st === "skipped"
                    ? ("bad" as const)
                    : undefined,
          };
        });
      return {
        title: isId ? "Konsistensi Latihan (Training)" : "Training Consistency",
        icon: <FillDumbbellIcon />,
        headline: hasTrainingData ? `${trainingPct}%` : "—",
        rating: ratePercentageScore(trainingPct, hasTrainingData),
        formula: isId
          ? "Dihitung dari hari latihan yang diselesaikan dibagi total hari latihan terjadwal dalam 30 hari terakhir (hari Rest & Connect tidak mengurangi persentase)."
          : "Calculated as completed training sessions divided by scheduled training days over the last 30 days (Rest & Connect days do not penalize your score).",
        criteria: "GOOD: ≥ 80% · AVG: 50%–79% · BAD: < 50%",
        history,
      };
    }

    if (selectedMetricDetail === "sleep") {
      const avgMins =
        validSleeps.length > 0
          ? Math.round(validSleeps.reduce((a, s) => a + s.mins, 0) / validSleeps.length)
          : 0;
      const history = elapsedDesc
        .map((d) => ({
          d,
          mins: calcSleepMins(d.userProgress?.bedtime, d.userProgress?.wakeTime),
        }))
        .filter(({ mins }) => mins > 0)
        .map(({ d, mins }) => ({
          key: d.id,
          dateLabel: dayLabelOf(d),
          valueLabel: formatSleepHours(mins),
          subLabel: `${d.userProgress?.bedtime || "22:00"} – ${d.userProgress?.wakeTime || "06:30"}`,
          rating: rateSleepMinutes(mins),
        }));
      return {
        title: isId ? "Rata-Rata Tidur (Sleep Average)" : "Sleep Average",
        icon: <FillMoonIcon />,
        headline: avgMins > 0 ? formatSleepHours(avgMins) : "—",
        rating: rateSleepMinutes(avgMins),
        formula: isId
          ? "Rata-rata durasi tidur dari jam tidur (Bedtime) hingga jam bangun (Wake Time) pada malam yang dicatat (rentang valid 1–18 jam)."
          : "Average sleep duration from Bedtime to Wake Time across all logged nights in the last 30 days (1–18h valid window).",
        criteria: isId
          ? "GOOD: 7–9 jam · AVG: 6–6.9 jam atau 9.1–10 jam · BAD: < 6 jam atau > 10 jam"
          : "GOOD: 7–9 hours · AVG: 6–6.9h or 9.1–10h · BAD: < 6h or > 10h",
        history,
      };
    }

    // macros
    const getMac = (d: PlanDay) => {
      const p = d.userProgress;
      if (!p) return { carbsG: 0, proteinG: 0, fatG: 0 };
      if ((p.carbsG ?? 0) > 0 || (p.proteinG ?? 0) > 0 || (p.fatG ?? 0) > 0) {
        return { carbsG: p.carbsG ?? 0, proteinG: p.proteinG ?? 0, fatG: p.fatG ?? 0 };
      }
      const leg = extractNutritionFromMealNotes(p.mealNotes);
      return { carbsG: leg.carbsG, proteinG: leg.proteinG, fatG: leg.fatG };
    };
    const macroRows = elapsedDesc
      .map((d) => ({ d, m: getMac(d) }))
      .filter(({ m }) => m.carbsG > 0 || m.proteinG > 0 || m.fatG > 0);
    const avgC =
      macroRows.length > 0
        ? Math.round(macroRows.reduce((a, r) => a + r.m.carbsG, 0) / macroRows.length)
        : 0;
    const avgP =
      macroRows.length > 0
        ? Math.round(macroRows.reduce((a, r) => a + r.m.proteinG, 0) / macroRows.length)
        : 0;
    const avgF =
      macroRows.length > 0
        ? Math.round(macroRows.reduce((a, r) => a + r.m.fatG, 0) / macroRows.length)
        : 0;
    const avgSplit = computeMacroCalorieSplit(avgC, avgP, avgF);
    const history = macroRows.map(({ d, m }) => {
      const sp = computeMacroCalorieSplit(m.carbsG, m.proteinG, m.fatG);
      return {
        key: d.id,
        dateLabel: dayLabelOf(d),
        valueLabel: `C ${sp.carbsPct}% · P ${sp.proteinPct}% · F ${sp.fatPct}%`,
        subLabel: `Carbs ${m.carbsG}g · Protein ${m.proteinG}g · Fat ${m.fatG}g`,
        rating: undefined as MetricRating | undefined,
      };
    });
    return {
      title: isId ? "Komposisi Makro (Macros)" : "Macronutrients Split",
      icon: <FillUtensilsIcon />,
      headline:
        macroRows.length > 0
          ? `C ${avgSplit.carbsPct}% · P ${avgSplit.proteinPct}% · F ${avgSplit.fatPct}%`
          : "—",
      rating: undefined,
      formula: isId
        ? "Rata-rata pembagian energi makronutrisi harian selama 30 hari terakhir berdasarkan konversi kalori standar Atwater: Karbohidrat ×4 kcal/g, Protein ×4 kcal/g, dan Lemak ×9 kcal/g."
        : "30-day average daily macronutrient calorie distribution using standard Atwater energy factors: Carbs ×4 kcal/g, Protein ×4 kcal/g, and Fat ×9 kcal/g.",
      criteria: isId
        ? "Panduan seimbang umum: Karbohidrat 45–55% · Protein 25–35% · Lemak 20–30%"
        : "Balanced reference split: Carbs 45–55% · Protein 25–35% · Fat 20–30%",
      history,
    };
  })();

  return (
    <section className="w-full space-y-3 sm:space-y-4">
      {/* Row 1 (50/50): Weight (/mo) & Daily Steps (/day) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <WeightWidget
          days={sorted}
          bodyMetricLogs={bodyMetricLogs}
          programId={programId}
          currentDayNumber={todayDayNum}
          onClick={() => setSelectedMetricDetail("weight")}
        />
        <StepsWidget
          days={dailyWidgetDays}
          currentDayNumber={focusDayNum}
          onClick={() => setSelectedMetricDetail("steps")}
        />
      </div>

      {/* Row 2 (50/50): Calories (/day) & Water (/day) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <CaloriesWidget
          days={dailyWidgetDays}
          currentDayNumber={focusDayNum}
          calorieTarget={calorieTarget}
          onClick={() => setSelectedMetricDetail("calories")}
        />
        <HydrationWidget
          days={dailyWidgetDays}
          currentDayNumber={focusDayNum}
          onClick={() => setSelectedMetricDetail("water")}
        />
      </div>

      {/* Row 3: Training (/mo - Global 30-Day Heatmap Grid, WIB Weekday Aligned) */}
      <TrainingWidget
        days={sorted}
        pct={trainingPct}
        currentDayNumber={todayDayNum}
        deltaPct={trainingDelta}
        hasData={hasTrainingData}
        onClick={() => setSelectedMetricDetail("training")}
      />

      {/* Row 4: Sleep Average (/mo - 30-Day Line Chart + Delta in Minutes) */}
      <SleepWidget
        days={sorted}
        deltaMins={sleepDeltaMins}
        currentDayNumber={todayDayNum}
        onClick={() => setSelectedMetricDetail("sleep")}
      />

      {/* Row 5: Macros (/mo - 30-Day Caloric 4/4/9 Carbs / Protein / Fat Donut Chart) */}
      <MacrosWidget
        days={sorted}
        currentDayNumber={todayDayNum}
        onClick={() => setSelectedMetricDetail("macros")}
      />

      {/* Dedicated Fullscreen Metric Detail & History Page */}
      {detailViewData &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={detailViewData.title}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "calc(2rem + env(safe-area-inset-bottom))",
            }}
            className="fixed inset-0 z-[100] overflow-y-auto bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 animate-in fade-in duration-150"
          >
            <div className="max-w-xl mx-auto px-4 sm:px-6 py-4 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <HeaderBackButton onClick={() => setSelectedMetricDetail(null)} />
                {renderStatusPill(detailViewData.rating)}
              </div>

              {/* Current Metric Summary */}
              <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-5 space-y-2 border border-zinc-200/50 dark:border-white/10">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  <span className="text-zinc-900 dark:text-white flex items-center">
                    {detailViewData.icon}
                  </span>
                  <span>{detailViewData.title}</span>
                </div>
                <p className="text-3xl sm:text-4xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums">
                  {detailViewData.headline}
                </p>
              </div>

              {/* Calculation Info & Rating Thresholds */}
              <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-5 space-y-3 border border-zinc-200/50 dark:border-white/10">
                <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-900 dark:text-white">
                  {isId ? "Informasi Perhitungan" : "Calculation & Criteria"}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {detailViewData.formula}
                </p>
                <div className="rounded-xl bg-white/80 dark:bg-white/[0.05] px-3.5 py-2.5 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {detailViewData.criteria}
                </div>
              </div>

              {/* Recorded History List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-900 dark:text-white">
                    {isId ? "Riwayat (History)" : "History"}
                  </h3>
                  <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                    {detailViewData.history.length}{" "}
                    {isId ? "catatan" : detailViewData.history.length === 1 ? "entry" : "entries"}
                  </span>
                </div>

                {detailViewData.history.length === 0 ? (
                  <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    {isId
                      ? "Belum ada riwayat yang tercatat untuk metrik ini."
                      : "No recorded history yet for this metric."}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {detailViewData.history.map((item) => (
                      <div
                        key={item.key}
                        className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] px-4 py-3 border border-zinc-200/50 dark:border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-mono font-medium text-zinc-900 dark:text-white">
                            {item.dateLabel}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {item.subLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white tabular-nums">
                            {item.valueLabel}
                          </span>
                          {renderStatusPill(item.rating)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}
    </section>
  );
}
