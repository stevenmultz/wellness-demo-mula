"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  GlassWater,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import {
  wellnessGetUserPreferences,
  wellnessSaveUserPreferences,
} from "@/wellness/actions/daily-log";
import type { CustomWaterVesselDTO } from "@/wellness/services/daily-log";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { FOOD_CATALOG } from "@/wellness/utils/food-catalog";
import { WATER_TARGET_ML } from "@/wellness/utils/wellness-metrics";
import {
  BEDTIME_PRESETS,
  HOURS_24,
  MINUTES_60,
  SLEEP_FEELINGS,
  TIME_24H_RE,
  WAKETIME_PRESETS,
  formatDuration,
  pad2,
  type FeelingOption,
  type MealDraft,
  type SubStepId,
} from "./checkInUtils";

export function StepHeader({
  title,
  subtitle,
}: {
  eyebrow?: string;
  rightLabel?: string;
  title: string;
  subtitle?: string | null;
  quote?: string | null;
}) {
  return (
    <div className="space-y-1 pb-1">
      <h1 className="text-xl sm:text-2xl font-geometric font-normal tracking-tight text-zinc-950 dark:text-white leading-snug">
        {title}
      </h1>
      {subtitle && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function FeelingSelector({
  items,
  selected,
  onSelect,
}: {
  items: ReadonlyArray<FeelingOption>;
  selected: string;
  onSelect: (label: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {items.map((item) => {
        const active = selected === item.label;
        const ItemIcon = item.Icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={() => onSelect(item.label)}
            className={`w-full p-4 rounded-2xl border text-left transition select-none flex items-center gap-3.5 cursor-pointer ${
              active
                ? "border-zinc-950 dark:border-white bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm"
                : "border-zinc-200 dark:border-white/15 bg-white dark:bg-[#141414] text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-white/25"
            }`}
          >
            {ItemIcon && (
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  active
                    ? "bg-white/15 text-white dark:bg-zinc-950/10 dark:text-zinc-950"
                    : "bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white"
                }`}
              >
                <ItemIcon className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-semibold ${
                  active ? "text-white dark:text-zinc-950" : "text-zinc-950 dark:text-white"
                }`}
              >
                {item.label}
              </p>
              <p
                className={`text-xs mt-0.5 leading-relaxed ${
                  active
                    ? "text-white/80 dark:text-zinc-950/80"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {item.desc}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function loadCustomTimePresets(storageKey: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string" && TIME_24H_RE.test(x)).slice(0, 9);
  } catch {
    return [];
  }
}

function saveCustomTimePresets(storageKey: string, list: string[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    /* ignore storage quota errors */
  }
}

function TimeInputField({
  idPrefix,
  label,
  value,
  presets,
  defaultHour = 6,
  onChange,
}: {
  idPrefix: string;
  label: string;
  value: string;
  presets: readonly string[];
  defaultHour?: number;
  onChange: (next: string) => void;
}) {
  const storageKey = `zera:sleep-presets:${idPrefix}`;
  const [customPresets, setCustomPresets] = useState<string[]>([]);
  const [addingPreset, setAddingPreset] = useState(false);
  const [presetHour, setPresetHour] = useState(() => pad2(defaultHour));
  const [presetMin, setPresetMin] = useState("00");

  useEffect(() => {
    setCustomPresets(loadCustomTimePresets(storageKey));
  }, [storageKey]);

  const validMatch = TIME_24H_RE.exec(value);
  const hourStr = validMatch ? validMatch[1] : "";
  const minStr = validMatch ? validMatch[2] : "";

  const allPresets = [
    ...presets,
    ...customPresets.filter((t) => !presets.includes(t)),
  ];

  const handleOpenAddPreset = () => {
    if (validMatch) {
      setPresetHour(validMatch[1]);
      setPresetMin(validMatch[2]);
    } else {
      setPresetHour(pad2(defaultHour));
      setPresetMin("00");
    }
    setAddingPreset((prev) => !prev);
  };

  const handleSavePreset = () => {
    const candidate = `${presetHour}:${presetMin}`;
    if (!TIME_24H_RE.test(candidate)) return;
    if (!presets.includes(candidate) && !customPresets.includes(candidate)) {
      const next = [...customPresets, candidate].slice(-9);
      setCustomPresets(next);
      saveCustomTimePresets(storageKey, next);
    }
    onChange(candidate);
    setAddingPreset(false);
  };

  const handleRemoveCustomPreset = (target: string) => {
    const next = customPresets.filter((t) => t !== target);
    setCustomPresets(next);
    saveCustomTimePresets(storageKey, next);
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="grid grid-cols-2 gap-3 min-w-0" role="group" aria-label={label}>
        <label
          htmlFor={`${idPrefix}-hour`}
          className="relative block rounded-2xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-white/15 px-4 py-3 focus-within:border-zinc-950 dark:focus-within:border-white transition min-w-0 cursor-pointer"
        >
          <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Hour
          </span>
          <div className="relative flex items-center">
            <select
              id={`${idPrefix}-hour`}
              aria-label={`${label} hour`}
              value={hourStr}
              onChange={(e) => {
                const nextHour = e.target.value;
                if (!nextHour) {
                  onChange("");
                  return;
                }
                onChange(`${nextHour}:${minStr || "00"}`);
              }}
              className={`w-full min-w-0 appearance-none bg-transparent border-0 text-base sm:text-lg font-medium tabular-nums outline-none cursor-pointer pr-6 ${
                hourStr
                  ? "text-zinc-950 dark:text-white"
                  : "text-zinc-400 dark:text-zinc-500"
              }`}
            >
              <option value="" className="bg-white dark:bg-[#141414] text-zinc-500">
                Select
              </option>
              {HOURS_24.map((h) => (
                <option
                  key={h}
                  value={h}
                  className="bg-white dark:bg-[#141414] text-zinc-950 dark:text-white"
                >
                  {h}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none absolute right-0" />
          </div>
        </label>

        <label
          htmlFor={`${idPrefix}-minute`}
          className="relative block rounded-2xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-white/15 px-4 py-3 focus-within:border-zinc-950 dark:focus-within:border-white transition min-w-0 cursor-pointer"
        >
          <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Minute
          </span>
          <div className="relative flex items-center">
            <select
              id={`${idPrefix}-minute`}
              aria-label={`${label} minute`}
              value={minStr}
              onChange={(e) => {
                const nextMin = e.target.value;
                if (!nextMin) {
                  onChange("");
                  return;
                }
                onChange(`${hourStr || pad2(defaultHour)}:${nextMin}`);
              }}
              className={`w-full min-w-0 appearance-none bg-transparent border-0 text-base sm:text-lg font-medium tabular-nums outline-none cursor-pointer pr-6 ${
                minStr
                  ? "text-zinc-950 dark:text-white"
                  : "text-zinc-400 dark:text-zinc-500"
              }`}
            >
              <option value="" className="bg-white dark:bg-[#141414] text-zinc-500">
                Select
              </option>
              {MINUTES_60.map((m) => (
                <option
                  key={m}
                  value={m}
                  className="bg-white dark:bg-[#141414] text-zinc-950 dark:text-white"
                >
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none absolute right-0" />
          </div>
        </label>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Quick Presets
          </span>
          <button
            type="button"
            onClick={handleOpenAddPreset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-200/75 dark:bg-white/10 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300/70 dark:hover:bg-white/15 transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{addingPreset ? "Cancel" : "Add Preset"}</span>
          </button>
        </div>

        {addingPreset && (
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-white/15 flex items-center gap-2">
            <select
              aria-label="Custom preset hour"
              value={presetHour}
              onChange={(e) => setPresetHour(e.target.value)}
              className="flex-1 h-10 px-3 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-sm font-medium tabular-nums text-zinc-950 dark:text-white outline-none cursor-pointer"
            >
              {HOURS_24.map((h) => (
                <option key={h} value={h} className="bg-white dark:bg-[#141414]">
                  {h}
                </option>
              ))}
            </select>
            <span className="text-sm font-bold text-zinc-400">:</span>
            <select
              aria-label="Custom preset minute"
              value={presetMin}
              onChange={(e) => setPresetMin(e.target.value)}
              className="flex-1 h-10 px-3 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-sm font-medium tabular-nums text-zinc-950 dark:text-white outline-none cursor-pointer"
            >
              {MINUTES_60.map((m) => (
                <option key={m} value={m} className="bg-white dark:bg-[#141414]">
                  {m}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSavePreset}
              className="h-10 px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 active:scale-95 transition cursor-pointer shrink-0"
            >
              Save
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          {allPresets.map((t) => {
            const isCustom = !presets.includes(t);
            const isSelected = value === t;
            return (
              <div key={t} className="relative">
                <button
                  type="button"
                  onClick={() => onChange(t)}
                  className={`w-full h-11 rounded-xl text-xs sm:text-sm font-medium tabular-nums transition active:scale-95 cursor-pointer ${
                    isSelected
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                      : "bg-white dark:bg-[#141414] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/15 hover:border-zinc-300 dark:hover:border-white/25"
                  }`}
                >
                  {t}
                </button>
                {isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveCustomPreset(t);
                    }}
                    aria-label={`Remove ${t} preset`}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-800 dark:bg-zinc-200 text-white dark:text-zinc-900 flex items-center justify-center shadow-xs hover:opacity-90 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SleepStepView({
  currentSubStep,
  dayNumber,
  sleepRecommendation,
  wake,
  bed,
  sleepFeeling,
  totalSleepMins,
  sleepQuality,
  onChangeWake,
  onChangeBed,
  onChangeSleepFeeling,
}: {
  currentSubStep: SubStepId;
  dayNumber: number;
  sleepRecommendation?: string | null;
  wake: string;
  bed: string;
  sleepFeeling: string;
  totalSleepMins: number;
  sleepQuality: { label: string; cls: string } | null;
  onChangeWake: (v: string) => void;
  onChangeBed: (v: string) => void;
  onChangeSleepFeeling: (v: string) => void;
}) {
  void dayNumber;
  void sleepRecommendation;
  if (currentSubStep === "wake") {
    return (
      <div className="space-y-6 min-w-0">
        <StepHeader title="What time did you wake up?" />
        <TimeInputField
          idPrefix="wake-time"
          label="Wake time"
          value={wake}
          presets={WAKETIME_PRESETS}
          defaultHour={6}
          onChange={onChangeWake}
        />
        {totalSleepMins > 0 && (
          <div className="pt-3 border-t border-zinc-200/90 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">
              Calculated Rest
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm text-zinc-950 dark:text-white">
                {formatDuration(totalSleepMins)}
              </span>
              {sleepQuality && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${sleepQuality.cls}`}
                >
                  {sleepQuality.label}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (currentSubStep === "bed") {
    return (
      <div className="space-y-6 min-w-0">
        <StepHeader title="What time did you go to bed?" />
        <TimeInputField
          idPrefix="bed-time"
          label="Bedtime"
          value={bed}
          presets={BEDTIME_PRESETS}
          defaultHour={22}
          onChange={onChangeBed}
        />
        {totalSleepMins > 0 && (
          <div className="pt-3 border-t border-zinc-200/90 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">
              Calculated Rest
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm text-zinc-950 dark:text-white">
                {formatDuration(totalSleepMins)}
              </span>
              {sleepQuality && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${sleepQuality.cls}`}
                >
                  {sleepQuality.label}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <StepHeader title="How do you feel after waking up?" />
      <FeelingSelector
        items={SLEEP_FEELINGS}
        selected={sleepFeeling}
        onSelect={onChangeSleepFeeling}
      />

      {(sleepFeeling.toLowerCase().includes("sakit") ||
        sleepFeeling.toLowerCase().includes("sick") ||
        sleepFeeling.toLowerCase().includes("unwell")) && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs leading-relaxed space-y-1.5 animate-in fade-in duration-200">
          <p className="font-semibold text-amber-800 dark:text-amber-300">
            Rest &amp; Recovery Recommended
          </p>
          <p className="text-zinc-700 dark:text-zinc-300">
            Your recovery comes first. If you are feeling unwell today, prioritize full rest, warm hydration, and skip heavy intensity so your immune system can recover faster.
          </p>
        </div>
      )}
    </div>
  );
}

export { SimpleMealStep as MealStepView } from './SimpleMealStep';

function BottleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10 2h4" />
      <path d="M10 2v3a2 2 0 0 1-.6 1.4L8 8a2 2 0 0 0-.6 1.4V20a2 2 0 0 0 2 2h5.2a2 2 0 0 0 2-2V9.4a2 2 0 0 0-.6-1.4l-1.4-1.6A2 2 0 0 1 14 5V2" />
      <line x1="8" y1="14" x2="16" y2="14" />
    </svg>
  );
}

function TumblerIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7 3h10l-1.5 17a2 2 0 0 1-2 1.9h-3a2 2 0 0 1-2-1.9L7 3z" />
      <line x1="6" y1="3" x2="18" y2="3" />
      <line x1="8" y1="10" x2="16" y2="10" />
    </svg>
  );
}

const DEFAULT_WATER_VESSELS = [
  {
    id: "glass",
    nameEn: "Glass",
    nameId: "Gelas",
    defaultMl: 250,
    Icon: GlassWater,
  },
  {
    id: "bottle",
    nameEn: "Bottle",
    nameId: "Botol",
    defaultMl: 500,
    Icon: BottleIcon,
  },
] as const;

type VesselId = (typeof DEFAULT_WATER_VESSELS)[number]["id"];
type VesselSizesMap = Record<VesselId, number>;
type CustomVesselIconType = CustomWaterVesselDTO["icon"];

const WATER_VESSELS_STORAGE_KEY = "zera:water-vessels:v1";
const CUSTOM_WATER_VESSELS_STORAGE_KEY = "zera:custom-water-vessels:v1";

function loadVesselSizes(): VesselSizesMap {
  const defaults: VesselSizesMap = {
    glass: 250,
    bottle: 500,
  };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(WATER_VESSELS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<VesselId, unknown>>;
    for (const v of DEFAULT_WATER_VESSELS) {
      const n = Number(parsed?.[v.id]);
      if (Number.isFinite(n) && n >= 30 && n <= 5000) {
        defaults[v.id] = Math.round(n);
      }
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function loadCustomWaterVessels(): CustomWaterVesselDTO[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_WATER_VESSELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: CustomWaterVesselDTO[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 64) : "";
      const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 40) : "";
      const ml = Number(obj.ml);
      const icon: CustomVesselIconType =
        obj.icon === "glass" || obj.icon === "bottle" || obj.icon === "tumbler"
          ? obj.icon
          : "tumbler";
      if (id && name && Number.isFinite(ml) && ml >= 30 && ml <= 5000) {
        valid.push({ id, name, ml: Math.round(ml), icon });
      }
      if (valid.length >= 12) break;
    }
    return valid;
  } catch {
    return [];
  }
}

function saveCustomWaterVessels(items: CustomWaterVesselDTO[]) {
  try {
    window.localStorage.setItem(CUSTOM_WATER_VESSELS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore storage quota errors */
  }
}

function getVesselIconComponent(icon: CustomVesselIconType) {
  if (icon === "glass") return GlassWater;
  if (icon === "bottle") return BottleIcon;
  return TumblerIcon;
}

export function WaterStepView({
  waterMl,
  onChangeWaterMl,
  urineColor: _urineColor = null,
  onChangeUrineColor: _onChangeUrineColor,
}: {
  waterMl: number;
  onChangeWaterMl: (next: number) => void;
  urineColor?: string | null;
  onChangeUrineColor?: (next: string | null) => void;
}) {
  void _urineColor;
  void _onChangeUrineColor;

  const { locale } = useLocale();
  const isId = locale === "id";
  const TARGET_ML = WATER_TARGET_ML;
  const safeWaterMl = Math.max(0, waterMl || 0);
  const pct = Math.min(100, Math.round((safeWaterMl / TARGET_ML) * 100));

  const [vesselSizes, setVesselSizes] = useState<VesselSizesMap>(() => ({
    glass: 250,
    bottle: 500,
  }));
  const [customVessels, setCustomVessels] = useState<CustomWaterVesselDTO[]>([]);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customIcon, setCustomIcon] = useState<CustomVesselIconType>("tumbler");
  const [customMlInput, setCustomMlInput] = useState("750");
  const [customNameInput, setCustomNameInput] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    setVesselSizes(loadVesselSizes());
    setCustomVessels(loadCustomWaterVessels());
    let cancelled = false;
    void wellnessGetUserPreferences().then((res) => {
      if (cancelled || !res.success || !res.data) return;
      const dbVessels = res.data.waterVessels;
      if (dbVessels) {
        setVesselSizes((prev) => ({
          glass: dbVessels.glass || prev.glass,
          bottle: dbVessels.bottle || prev.bottle,
        }));
      }
      if (Array.isArray(res.data.customWaterVessels)) {
        setCustomVessels(res.data.customWaterVessels);
        saveCustomWaterVessels(res.data.customWaterVessels);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const addAmount = (delta: number) => {
    const next = Math.max(0, Math.min(15000, safeWaterMl + delta));
    onChangeWaterMl(next);
  };

  const handleReset = () => {
    onChangeWaterMl(0);
  };

  const handleCreateCustomVessel = () => {
    const parsedMl = parseInt(customMlInput.trim(), 10);
    if (Number.isNaN(parsedMl) || parsedMl < 30 || parsedMl > 5000) {
      setCustomError(
        isId
          ? "Masukkan ukuran antara 30 hingga 5.000 ml."
          : "Enter a size between 30 and 5,000 ml."
      );
      return;
    }
    const defaultTypeLabel =
      customIcon === "glass"
        ? isId
          ? "Gelas"
          : "Glass"
        : customIcon === "bottle"
          ? isId
            ? "Botol"
            : "Bottle"
          : "Tumbler";
    const resolvedName =
      customNameInput.trim().slice(0, 40) || `${defaultTypeLabel} ${parsedMl} ml`;
    const newVessel: CustomWaterVesselDTO = {
      id: `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: resolvedName,
      ml: Math.round(parsedMl),
      icon: customIcon,
    };

    const nextList = [...customVessels, newVessel].slice(0, 12);
    setCustomVessels(nextList);
    saveCustomWaterVessels(nextList);
    void wellnessSaveUserPreferences({ customWaterVessels: nextList });

    setAddingCustom(false);
    setCustomNameInput("");
    setCustomMlInput("750");
    setCustomError(null);
  };

  const handleDeleteCustomVessel = (id: string) => {
    const nextList = customVessels.filter((v) => v.id !== id);
    setCustomVessels(nextList);
    saveCustomWaterVessels(nextList);
    void wellnessSaveUserPreferences({ customWaterVessels: nextList });
  };

  const totalVesselCount = DEFAULT_WATER_VESSELS.length + customVessels.length;
  const plusSpansFullRow = totalVesselCount % 2 === 0;

  return (
    <div className="space-y-6 min-w-0">
      <StepHeader
        title={
          isId
            ? "Berapa banyak air yang Anda minum hari ini?"
            : "How much water did you drink today?"
        }
        subtitle={
          isId
            ? "Tambahkan dari gelas, botol, atau ukuran custom tumbler Anda di bawah."
            : "Add your intake using a glass, bottle, or your own custom tumbler size below."
        }
      />

      {/* Top Section: Total Water Consumed Today */}
      <div className="p-5 rounded-2xl bg-white/85 dark:bg-[#141414] border border-zinc-200/80 dark:border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {isId ? "Total Air Dikonsumsi Hari Ini" : "Total Water Consumed Today"}
          </span>
          {safeWaterMl > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl sm:text-4xl font-geometric font-semibold tabular-nums tracking-tight text-zinc-950 dark:text-white leading-none">
              {safeWaterMl.toLocaleString()}
            </span>
            <span className="text-sm font-mono font-semibold text-zinc-500 dark:text-zinc-400">
              ml
            </span>
          </div>

          <span className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
            {(safeWaterMl / 1000).toFixed(2).replace(/\.?0+$/, (m) => (m === ".00" ? ".0" : m))} L /{" "}
            {(TARGET_ML / 1000).toFixed(1)} L ({pct}%)
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-zinc-950 dark:bg-white transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Bottom Section: Glass, Bottle & + Custom Vessel Sizes */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {DEFAULT_WATER_VESSELS.map((c) => {
            const ContainerIcon = c.Icon;
            const vesselMl = vesselSizes[c.id] || c.defaultMl;
            const displayName = isId ? c.nameId : c.nameEn;

            return (
              <div
                key={c.id}
                className="p-4 rounded-2xl border border-zinc-200/90 dark:border-white/15 bg-white dark:bg-[#141414] shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white flex items-center justify-center shrink-0">
                    <ContainerIcon className="w-4.5 h-4.5" />
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 tabular-nums">
                    {vesselMl} ml
                  </span>
                </div>

                <div>
                  <span className="block text-sm font-semibold text-zinc-950 dark:text-white leading-tight truncate">
                    {displayName}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={safeWaterMl <= 0}
                    onClick={() => addAmount(-vesselMl)}
                    aria-label={`Subtract ${vesselMl} ml (${displayName})`}
                    className="h-9 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safeWaterMl >= 15000}
                    onClick={() => addAmount(vesselMl)}
                    aria-label={`Add ${vesselMl} ml (${displayName})`}
                    className="h-9 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {customVessels.map((cv) => {
            const CustomIcon = getVesselIconComponent(cv.icon);
            return (
              <div
                key={cv.id}
                className="relative p-4 rounded-2xl border border-zinc-200/90 dark:border-white/15 bg-white dark:bg-[#141414] shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white flex items-center justify-center shrink-0">
                    <CustomIcon className="w-4.5 h-4.5" />
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 tabular-nums">
                      {cv.ml} ml
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomVessel(cv.id)}
                      aria-label={`Remove ${cv.name}`}
                      className="w-6 h-6 rounded-full text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-sm font-semibold text-zinc-950 dark:text-white leading-tight truncate">
                    {cv.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={safeWaterMl <= 0}
                    onClick={() => addAmount(-cv.ml)}
                    aria-label={`Subtract ${cv.ml} ml (${cv.name})`}
                    className="h-9 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safeWaterMl >= 15000}
                    onClick={() => addAmount(cv.ml)}
                    aria-label={`Add ${cv.ml} ml (${cv.name})`}
                    className="h-9 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {customVessels.length < 12 && !addingCustom && (
            <button
              type="button"
              onClick={() => {
                setAddingCustom(true);
                setCustomError(null);
              }}
              className={`${
                plusSpansFullRow ? "col-span-2 py-3.5" : "col-span-1 p-4"
              } rounded-2xl border border-dashed border-zinc-300 dark:border-white/20 bg-white/60 dark:bg-white/[0.03] hover:border-zinc-950 dark:hover:border-white hover:bg-white dark:hover:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer`}
            >
              <span className="w-7 h-7 rounded-full bg-zinc-200/80 dark:bg-white/10 text-zinc-950 dark:text-white flex items-center justify-center shrink-0">
                <Plus className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold">
                {isId ? "Tambah Ukuran Custom" : "Add Custom Size"}
              </span>
            </button>
          )}
        </div>

        {/* Inline Custom Vessel Creator */}
        {addingCustom && (
          <div className="p-4 rounded-2xl border border-zinc-300 dark:border-white/20 bg-white dark:bg-[#141414] space-y-3.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                {isId
                  ? "Tambah Ukuran Tumbler / Botol / Gelas"
                  : "Add Custom Tumbler / Bottle / Glass"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAddingCustom(false);
                  setCustomError(null);
                }}
                aria-label="Cancel custom vessel"
                className="w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "tumbler", labelEn: "Tumbler", labelId: "Tumbler", Icon: TumblerIcon },
                  { id: "bottle", labelEn: "Bottle", labelId: "Botol", Icon: BottleIcon },
                  { id: "glass", labelEn: "Glass", labelId: "Gelas", Icon: GlassWater },
                ] as const
              ).map((opt) => {
                const active = customIcon === opt.id;
                const OptIcon = opt.Icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCustomIcon(opt.id)}
                    className={`h-9 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                        : "border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <OptIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{isId ? opt.labelId : opt.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={30}
                  max={5000}
                  step={25}
                  value={customMlInput}
                  onChange={(e) => {
                    setCustomMlInput(e.target.value);
                    setCustomError(null);
                  }}
                  placeholder={isId ? "Ukuran (mis. 750)" : "Size (e.g. 750)"}
                  className="w-full h-10 px-3.5 pr-10 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#18181b] text-sm font-mono font-semibold tabular-nums text-zinc-950 dark:text-white outline-none focus:border-zinc-950 dark:focus:border-white"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-400 pointer-events-none">
                  ml
                </span>
              </div>

              <input
                type="text"
                maxLength={40}
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                placeholder={
                  isId ? "Nama wadah (opsional)" : "Label (optional, e.g. My Tumbler)"
                }
                className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#18181b] text-xs font-medium text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            {customError && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {customError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddingCustom(false);
                  setCustomError(null);
                }}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleCreateCustomVessel}
                className="h-9 px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isId ? "Simpan Ukuran" : "Save Size"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
