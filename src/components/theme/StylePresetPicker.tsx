"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export type VisualStylePreset =
  | "blue-orange"
  | "green-orange"
  | "green-blue"
  | "orange-silver"
  | "red-platinum"
  | "teal-silver"
  | "navy-gold"
  | "garnet-blue"
  | "olive-amber"
  | "coral-ocean"
  | "monochrome";

export type StyleTone = "light";

export interface VisualStyleOption {
  id: VisualStylePreset;
  code: string;
  label: string;
  ratioSummary: string;
  canvas60: string;
  surface30: string;
  accent10Primary: string;
  accent10Secondary: string;
  tone: StyleTone;
  swatchGradient: string;
  themeColor: string;
}

export const STYLE_PRESET_STORAGE_KEY = "zera:visual-style-preset:v3";
const LEGACY_STORAGE_KEY = "zera:visual-style-preset:v2";
const STYLE_PRESET_EVENT = "zera:visual-style-preset-change";
const DEFAULT_STYLE_PRESET: VisualStylePreset = "blue-orange";

const LEGACY_PRESET_MAP: Record<string, VisualStylePreset> = {
  "cobalt-kingfisher": "blue-orange",
  "nitro-heatmap": "orange-silver",
  "army-champagne": "olive-amber",
  "rosso-carbon": "red-platinum",
  "petronas-silver": "teal-silver",
  "madrid-imperial": "navy-gold",
  "blaugrana-velvet": "garnet-blue",
  monochrome: "monochrome",
};

export const VISUAL_STYLE_OPTIONS: ReadonlyArray<VisualStyleOption> = [
  {
    id: "blue-orange",
    code: "01",
    label: "Blue + Orange",
    ratioSummary: "60% Porcelain White · 30% Ice Slate · 10% Cobalt & Mandarin",
    canvas60: "#FAFCFF",
    surface30: "#EDF2FA",
    accent10Primary: "#1447E6",
    accent10Secondary: "#FF6B1A",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #1447E6 0%, #FF6B1A 100%)",
    themeColor: "#fafcff",
  },
  {
    id: "green-orange",
    code: "02",
    label: "Green + Orange",
    ratioSummary: "60% Alabaster White · 30% Soft Sage · 10% Forest & Citrus",
    canvas60: "#FBFBF8",
    surface30: "#EEF3EC",
    accent10Primary: "#16653E",
    accent10Secondary: "#F26419",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #16653E 0%, #F26419 100%)",
    themeColor: "#fbfbf8",
  },
  {
    id: "green-blue",
    code: "03",
    label: "Green + Blue",
    ratioSummary: "60% Pearl White · 30% Glacial Mist · 10% Emerald & Sapphire",
    canvas60: "#F8FCFA",
    surface30: "#EAF2F0",
    accent10Primary: "#0D6E4F",
    accent10Secondary: "#1A56DB",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #0D6E4F 0%, #1A56DB 100%)",
    themeColor: "#f8fcfa",
  },
  {
    id: "orange-silver",
    code: "04",
    label: "Nitro Orange + Silver",
    ratioSummary: "60% Pure Studio White · 30% Brushed Chrome · 10% Papaya",
    canvas60: "#FAFAFC",
    surface30: "#ECEFF4",
    accent10Primary: "#FF4D00",
    accent10Secondary: "#475569",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #FF4D00 0%, #94A3B8 100%)",
    themeColor: "#fafafc",
  },
  {
    id: "red-platinum",
    code: "05",
    label: "Rosso Red + Platinum",
    ratioSummary: "60% Gallery White · 30% Warm Platinum · 10% Corsa Crimson",
    canvas60: "#FCFAF8",
    surface30: "#F2EDEA",
    accent10Primary: "#D61F2C",
    accent10Secondary: "#1E232B",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #D61F2C 0%, #334155 100%)",
    themeColor: "#fcfaf8",
  },
  {
    id: "teal-silver",
    code: "06",
    label: "Teal + Silver Arrow",
    ratioSummary: "60% Diamond White · 30% Silver Quartz · 10% Petronas Teal",
    canvas60: "#F8FBFB",
    surface30: "#EAF1F2",
    accent10Primary: "#00857A",
    accent10Secondary: "#334155",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #00857A 0%, #64748B 100%)",
    themeColor: "#f8fbfb",
  },
  {
    id: "navy-gold",
    code: "07",
    label: "Imperial Navy + Gold",
    ratioSummary: "60% Silk Ivory · 30% Champagne Linen · 10% Navy & Gold",
    canvas60: "#FCFBF7",
    surface30: "#F2EEE4",
    accent10Primary: "#1A2752",
    accent10Secondary: "#C5922B",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #1A2752 0%, #D4A23A 100%)",
    themeColor: "#fcfbf7",
  },
  {
    id: "garnet-blue",
    code: "08",
    label: "Garnet + Royal Blue",
    ratioSummary: "60% Crisp Pearl · 30% Cool Quartz · 10% Garnet & Cobalt",
    canvas60: "#FBF9FC",
    surface30: "#EFEBF5",
    accent10Primary: "#A50044",
    accent10Secondary: "#004D98",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #A50044 0%, #004D98 100%)",
    themeColor: "#fbf9fc",
  },
  {
    id: "olive-amber",
    code: "09",
    label: "Olive + Warm Orange",
    ratioSummary: "60% Limestone White · 30% Warm Oat · 10% Olive & Terracotta",
    canvas60: "#FAF9F5",
    surface30: "#EFECE3",
    accent10Primary: "#2B4A35",
    accent10Secondary: "#D96B27",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #2B4A35 0%, #D96B27 100%)",
    themeColor: "#faf9f5",
  },
  {
    id: "coral-ocean",
    code: "10",
    label: "Coral + Ocean Blue",
    ratioSummary: "60% Seashell White · 30% Mist Blue · 10% Coral & Lagoon",
    canvas60: "#FCF9F8",
    surface30: "#ECF2F7",
    accent10Primary: "#E54453",
    accent10Secondary: "#125699",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #E54453 0%, #125699 100%)",
    themeColor: "#fcf9f8",
  },
  {
    id: "monochrome",
    code: "00",
    label: "Monochrome Light",
    ratioSummary: "60% Paper White · 30% Neutral Stone · 10% Obsidian Ink",
    canvas60: "#F6F6F4",
    surface30: "#ECECEA",
    accent10Primary: "#18181B",
    accent10Secondary: "#71717A",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #18181B 0%, #71717A 100%)",
    themeColor: "#f6f6f4",
  },
];

const LIGHT_CYCLE_IDS: readonly VisualStylePreset[] = [
  "blue-orange",
  "green-orange",
  "green-blue",
  "orange-silver",
  "red-platinum",
  "teal-silver",
  "navy-gold",
  "garnet-blue",
  "olive-amber",
  "coral-ocean",
];

function isValidPreset(val: unknown): val is VisualStylePreset {
  return VISUAL_STYLE_OPTIONS.some((o) => o.id === val);
}

export function readVisualStylePreset(): VisualStylePreset {
  if (typeof window === "undefined") return DEFAULT_STYLE_PRESET;
  try {
    const raw = window.localStorage.getItem(STYLE_PRESET_STORAGE_KEY);
    if (isValidPreset(raw)) return raw;
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy && LEGACY_PRESET_MAP[legacy]) {
      return LEGACY_PRESET_MAP[legacy];
    }
    return DEFAULT_STYLE_PRESET;
  } catch {
    return DEFAULT_STYLE_PRESET;
  }
}

export function applyVisualStyleToDocument(preset: VisualStylePreset) {
  if (typeof document === "undefined") return;
  const opt =
    VISUAL_STYLE_OPTIONS.find((o) => o.id === preset) ?? VISUAL_STYLE_OPTIONS[0];
  document.documentElement.dataset.stylePreset = opt.id;
  document.documentElement.dataset.styleTone = "light";
  document.documentElement.style.backgroundColor = opt.themeColor;
  document.documentElement.style.setProperty("--splash-bg", opt.themeColor);
  document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
    el.setAttribute("content", opt.themeColor);
  });
}

export function setVisualStylePreset(preset: VisualStylePreset) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STYLE_PRESET_STORAGE_KEY, preset);
  } catch {
    /* ignore storage quota */
  }
  applyVisualStyleToDocument(preset);
  window.dispatchEvent(new Event(STYLE_PRESET_EVENT));
}

function subscribeStylePreset(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(STYLE_PRESET_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STYLE_PRESET_EVENT, handler);
  };
}

export function useVisualStylePreset(): VisualStylePreset {
  return useSyncExternalStore(
    subscribeStylePreset,
    readVisualStylePreset,
    () => DEFAULT_STYLE_PRESET
  );
}

export function StylePresetPicker({
  light = false,
  isId = false,
}: {
  light?: boolean;
  isId?: boolean;
}) {
  const preset = useVisualStylePreset();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyVisualStyleToDocument(preset);
  }, [preset]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const currentOpt =
    VISUAL_STYLE_OPTIONS.find((o) => o.id === preset) ?? VISUAL_STYLE_OPTIONS[0];

  const stepPreset = (delta: number) => {
    const curIdx = LIGHT_CYCLE_IDS.indexOf(preset);
    const baseIdx = curIdx >= 0 ? curIdx : 0;
    const nextIdx =
      (baseIdx + delta + LIGHT_CYCLE_IDS.length) % LIGHT_CYCLE_IDS.length;
    setVisualStylePreset(LIGHT_CYCLE_IDS[nextIdx]);
  };

  return (
    <div ref={containerRef} className="dashboard-nav-boxed relative shrink-0">
      <div
        className={`h-8 rounded-full border inline-flex items-center overflow-hidden shadow-2xs transition ${
          light
            ? "bg-white/20 border-white/30 text-white backdrop-blur-md"
            : "bg-white/95 border-zinc-200/90 text-zinc-900"
        }`}
      >
        <button
          type="button"
          onClick={() => stepPreset(-1)}
          aria-label="Previous palette"
          title={isId ? "Opsi warna sebelumnya" : "Previous palette"}
          className="h-full px-1.5 hover:opacity-75 active:scale-90 inline-flex items-center justify-center cursor-pointer transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Choose visual style"
          title={isId ? "Pilih palet Light 60-30-10" : "Choose 60-30-10 Light palette"}
          className="h-full px-2 inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold cursor-pointer active:scale-95 transition"
        >
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10 shadow-2xs"
            style={{ backgroundImage: currentOpt.swatchGradient }}
          />
          <span className="font-mono text-[10px] opacity-75">{currentOpt.code}</span>
          <span className="hidden sm:inline max-w-[116px] truncate">{currentOpt.label}</span>
        </button>

        <button
          type="button"
          onClick={() => stepPreset(1)}
          aria-label="Next palette"
          title={isId ? "Opsi warna berikutnya" : "Next palette"}
          className="h-full px-1.5 hover:opacity-75 active:scale-90 inline-flex items-center justify-center cursor-pointer transition"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label={isId ? "Pilih palet Light 60-30-10" : "Select Light 60-30-10 palette"}
          className="dashboard-nav-boxed absolute right-0 top-[calc(100%+0.55rem)] w-[312px] sm:w-[344px] max-h-[78dvh] overflow-y-auto rounded-3xl bg-white border border-zinc-200/90 text-zinc-900 shadow-xl p-2.5 z-[85] animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-2 flex items-center justify-between gap-2 border-b border-zinc-100">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-zinc-700" />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-900">
                Light 60 · 30 · 10 Themes
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">10 Options</span>
          </div>

          <div className="pt-2 space-y-1">
            {VISUAL_STYLE_OPTIONS.map((opt) => {
              const active = opt.id === preset;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setVisualStylePreset(opt.id);
                    setOpen(false);
                  }}
                  className={`w-full p-2.5 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                    active
                      ? "bg-zinc-100/90 border-zinc-300"
                      : "bg-transparent border-transparent hover:bg-zinc-50"
                  }`}
                >
                  {/* Visual 60 / 30 / 10 Ratio Swatch */}
                  <span
                    aria-hidden="true"
                    className="w-11 h-9 rounded-xl shrink-0 border border-zinc-200 overflow-hidden flex shadow-2xs"
                  >
                    <span style={{ backgroundColor: opt.canvas60, width: "60%" }} />
                    <span style={{ backgroundColor: opt.surface30, width: "26%" }} />
                    <span
                      style={{
                        backgroundImage: `linear-gradient(180deg, ${opt.accent10Primary} 0%, ${opt.accent10Primary} 55%, ${opt.accent10Secondary} 55%, ${opt.accent10Secondary} 100%)`,
                        width: "14%",
                      }}
                    />
                  </span>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-geometric font-semibold text-zinc-950 truncate">
                        <span className="font-mono text-[10px] text-zinc-400 mr-1.5">
                          {opt.code}
                        </span>
                        {opt.label}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-zinc-950 shrink-0" />}
                    </div>
                    <p className="text-[10px] text-zinc-500 leading-snug truncate">
                      {opt.ratioSummary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
