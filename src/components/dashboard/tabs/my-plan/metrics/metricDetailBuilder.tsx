"use client";

import { extractNutritionFromMealNotes } from "@/wellness/utils/nutrition";
import {
  STEPS_AVG_MIN,
  STEPS_GOOD_MIN,
  STEPS_TARGET_DAILY,
  WATER_TARGET_ML,
  buildCalorieTargetBands,
  computeDailyCaloriesSummary,
  computeMacroCalorieSplit,
  rateNetCalories,
  ratePercentageScore,
  rateSleepMinutes,
  rateStepsCount,
  rateWaterMl,
  rateWeeklyWeightChangeKg,
  type MetricRating,
  type PersonalizedCalorieTarget,
} from "@/wellness/utils/wellness-metrics";
import type { BodyMetricPoint } from "../../BodyProgressWidget";
import {
  FillDropletIcon,
  FillDumbbellIcon,
  FillFlameIcon,
  FillFootprintsIcon,
  FillMoonIcon,
  FillScaleIcon,
  FillUtensilsIcon,
} from "../../sharedFillIcons";
import { calcSleepMins, formatSleepHours, splitActivities, type PlanDay } from "../myPlanUtils";
import { formatMetricDate } from "./metricShared";
import { getTrainingDayStatus } from "./TrainingWidget";
import type { MetricDetailKey, MetricDetailViewData } from "./MetricDetailModal";

export function buildMetricDetailData({
  selectedMetricDetail,
  isId,
  sorted,
  dailyWidgetDays,
  todayDayNum,
  focusDayNum,
  bodyMetricLogs,
  mountNowMs,
  calorieTarget,
  trainingPct,
  hasTrainingData,
  validSleeps,
}: {
  selectedMetricDetail: MetricDetailKey | null;
  isId: boolean;
  sorted: PlanDay[];
  dailyWidgetDays: PlanDay[];
  todayDayNum: number;
  focusDayNum: number;
  bodyMetricLogs: BodyMetricPoint[];
  mountNowMs: number;
  calorieTarget: PersonalizedCalorieTarget;
  trainingPct: number;
  hasTrainingData: boolean;
  validSleeps: { dayNumber: number; mins: number }[];
}): MetricDetailViewData | null {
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

  return null;
}
