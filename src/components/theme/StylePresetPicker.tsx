"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export type VisualStylePreset =
  | "nitro-heatmap"
  | "army-champagne"
  | "rosso-carbon"
  | "cobalt-kingfisher"
  | "petronas-silver"
  | "madrid-imperial"
  | "blaugrana-velvet"
  | "monochrome";

export type StyleTone = "light" | "dark";

export interface VisualStyleOption {
  id: VisualStylePreset;
  code: string;
  label: string;
  inspirationId: string;
  inspirationEn: string;
  textureLabel: string;
  tone: StyleTone;
  swatchGradient: string;
  themeColor: string;
}

export const STYLE_PRESET_STORAGE_KEY = "zera:visual-style-preset:v2";
const STYLE_PRESET_EVENT = "zera:visual-style-preset-change";
const DEFAULT_STYLE_PRESET: VisualStylePreset = "nitro-heatmap";

export const VISUAL_STYLE_OPTIONS: ReadonlyArray<VisualStyleOption> = [
  {
    id: "nitro-heatmap",
    code: "01",
    label: "Nitro Orange × Silver Chrome",
    inspirationId: "McLaren F1 Aero × Burung Cock-of-the-Rock & Kuarsa Glasial",
    inspirationEn: "McLaren F1 Aero × Cock-of-the-Rock & Glacial Quartz",
    textureLabel: "Brushed Anodized + Film Grain",
    tone: "light",
    swatchGradient:
      "linear-gradient(135deg, #FF3D00 0%, #FF7A1F 46%, #D6DEE9 80%, #F7F9FC 100%)",
    themeColor: "#f4ece5",
  },
  {
    id: "army-champagne",
    code: "02",
    label: "Army Olive × Champagne Gold",
    inspirationId: "Aston Martin F1 × Burung Quetzal Zamrud & Batu Limestone",
    inspirationEn: "Aston Martin F1 × Resplendent Quetzal & Savanna Stone",
    textureLabel: "Technical Ripstop Weave",
    tone: "light",
    swatchGradient:
      "linear-gradient(135deg, #223829 0%, #3E5C47 44%, #C89E4C 76%, #EFECE2 100%)",
    themeColor: "#efeade",
  },
  {
    id: "rosso-carbon",
    code: "03",
    label: "Rosso Red × Forged Carbon",
    inspirationId: "Scuderia Ferrari F1 × Scarlet Macaw & Magma Obsidian",
    inspirationEn: "Scuderia Ferrari F1 × Scarlet Macaw & Obsidian Magma",
    textureLabel: "45° Carbon Twill Matrix",
    tone: "dark",
    swatchGradient:
      "linear-gradient(135deg, #090A0D 0%, #1C1D24 44%, #B80418 74%, #FF281E 100%)",
    themeColor: "#121015",
  },
  {
    id: "cobalt-kingfisher",
    code: "04",
    label: "Royal Blue × Sunset Mandarin",
    inspirationId: "NY Knicks Edition × Burung Kingfisher (Kuningan-Kobal)",
    inspirationEn: "NY Knicks × Common Kingfisher Cobalt & Mandarin",
    textureLabel: "Athletic Court Micro-Mesh",
    tone: "light",
    swatchGradient:
      "linear-gradient(135deg, #0E3B8F 0%, #1F5CE6 46%, #F56A1C 78%, #EDF2FA 100%)",
    themeColor: "#e3ecfa",
  },
  {
    id: "petronas-silver",
    code: "05",
    label: "Silver Arrow × Petronas Teal",
    inspirationId: "Mercedes-AMG F1 × Kupu-Kupu Peacock Swallowtail",
    inspirationEn: "Mercedes-AMG F1 × Peacock Swallowtail Iridescence",
    textureLabel: "Telemetry CAD Micro-Grid",
    tone: "dark",
    swatchGradient:
      "linear-gradient(135deg, #0C1216 0%, #24313A 42%, #9FB0BE 70%, #00D2BE 100%)",
    themeColor: "#121c22",
  },
  {
    id: "madrid-imperial",
    code: "06",
    label: "Imperial Ivory × Crown Gold",
    inspirationId: "Real Madrid Royalty × Anggrek Queen of the Night",
    inspirationEn: "Real Madrid Royalty × Queen of the Night Orchid",
    textureLabel: "Horology Sunburst Silk",
    tone: "light",
    swatchGradient:
      "linear-gradient(135deg, #FAF8F2 0%, #E7C16A 48%, #C59638 74%, #181F3D 100%)",
    themeColor: "#faf4e4",
  },
  {
    id: "blaugrana-velvet",
    code: "07",
    label: "Blaugrana Garnet × Sapphire",
    inspirationId: "FC Barcelona Heritage × Burung Kolibri Mango & Dahlia",
    inspirationEn: "FC Barcelona × Mango Hummingbird & Midnight Dahlia",
    textureLabel: "Velvet Stipple & Ribbing",
    tone: "dark",
    swatchGradient:
      "linear-gradient(135deg, #0D1022 0%, #004D98 42%, #A50044 76%, #EDBB00 100%)",
    themeColor: "#141329",
  },
  {
    id: "monochrome",
    code: "00",
    label: "Monochrome Baseline",
    inspirationId: "Palet netral monokrom asli (#f6f6f4)",
    inspirationEn: "Original neutral monochrome baseline (#f6f6f4)",
    textureLabel: "Flat Matte Paper",
    tone: "light",
    swatchGradient: "linear-gradient(135deg, #18181b 0%, #71717a 50%, #f6f6f4 100%)",
    themeColor: "#f6f6f4",
  },
];

const LUXURY_CYCLE_IDS: readonly VisualStylePreset[] = [
  "nitro-heatmap",
  "army-champagne",
  "rosso-carbon",
  "cobalt-kingfisher",
  "petronas-silver",
  "madrid-imperial",
  "blaugrana-velvet",
];

function isValidPreset(val: unknown): val is VisualStylePreset {
  return VISUAL_STYLE_OPTIONS.some((o) => o.id === val);
}

export function readVisualStylePreset(): VisualStylePreset {
  if (typeof window === "undefined") return DEFAULT_STYLE_PRESET;
  try {
    const raw = window.localStorage.getItem(STYLE_PRESET_STORAGE_KEY);
    return isValidPreset(raw) ? raw : DEFAULT_STYLE_PRESET;
  } catch {
    return DEFAULT_STYLE_PRESET;
  }
}

export function applyVisualStyleToDocument(preset: VisualStylePreset) {
  if (typeof document === "undefined") return;
  const opt =
    VISUAL_STYLE_OPTIONS.find((o) => o.id === preset) ?? VISUAL_STYLE_OPTIONS[0];
  document.documentElement.dataset.stylePreset = opt.id;
  document.documentElement.dataset.styleTone = opt.tone;
  document.documentElement.style.backgroundColor = opt.themeColor;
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
  const isDarkTone = currentOpt.tone === "dark" || light;

  const stepPreset = (delta: number) => {
    const curIdx = LUXURY_CYCLE_IDS.indexOf(preset);
    const baseIdx = curIdx >= 0 ? curIdx : 0;
    const nextIdx =
      (baseIdx + delta + LUXURY_CYCLE_IDS.length) % LUXURY_CYCLE_IDS.length;
    setVisualStylePreset(LUXURY_CYCLE_IDS[nextIdx]);
  };

  return (
    <div ref={containerRef} className="dashboard-nav-boxed relative shrink-0">
      <div
        className={`h-8 rounded-full border inline-flex items-center overflow-hidden shadow-2xs transition ${
          isDarkTone
            ? "bg-black/45 border-white/20 text-white backdrop-blur-md"
            : "bg-white/90 border-zinc-300/80 text-zinc-900"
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
          title={isId ? "Pilih dari 7 opsi Luxury Sport" : "Choose from 7 Luxury Sport palettes"}
          className="h-full px-2 inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold cursor-pointer active:scale-95 transition"
        >
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30 shadow-2xs"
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
          aria-label={isId ? "Pilih style Luxury Sport" : "Select Luxury Sport palette"}
          style={{ backgroundColor: "#111318", color: "#f5f6f8" }}
          className="dashboard-nav-boxed absolute right-0 top-[calc(100%+0.55rem)] w-[312px] sm:w-[340px] max-h-[78dvh] overflow-y-auto rounded-3xl border border-white/15 shadow-2xl p-2.5 z-[85] animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-2 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-white/90">
                {isId ? "7 Luxury Sport × Nature" : "7 Luxury Sport × Nature"}
              </span>
            </div>
            <span className="text-[10px] font-mono text-white/50">1–7 Live</span>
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
                  style={
                    active
                      ? {
                          backgroundColor: "rgba(255, 255, 255, 0.13)",
                          borderColor: "rgba(255, 255, 255, 0.28)",
                        }
                      : {
                          backgroundColor: "transparent",
                          borderColor: "transparent",
                        }
                  }
                  className="w-full p-2.5 rounded-2xl border text-left flex items-start gap-2.5 hover:bg-white/[0.07] transition cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="w-9 h-9 rounded-xl shrink-0 border border-white/25 shadow-sm mt-0.5"
                    style={{ backgroundImage: opt.swatchGradient }}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-geometric font-semibold text-white truncate">
                        <span className="font-mono text-[10px] text-white/55 mr-1.5">
                          {opt.code}
                        </span>
                        {opt.label}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#FF7A1F] shrink-0" />}
                    </div>
                    <p className="text-[10px] text-white/70 leading-snug line-clamp-1">
                      {isId ? opt.inspirationId : opt.inspirationEn}
                    </p>
                    <span className="inline-block text-[9px] font-mono uppercase tracking-wider text-white/45">
                      {opt.textureLabel} · {opt.tone === "dark" ? "Dark Cockpit" : "Light Luxe"}
                    </span>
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
