"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Sparkles } from "lucide-react";

export type VisualStylePreset =
  | "nitro-heatmap"
  | "chrome-core"
  | "thermal-aura"
  | "monochrome";

export const STYLE_PRESET_STORAGE_KEY = "zera:visual-style-preset:v1";
const STYLE_PRESET_EVENT = "zera:visual-style-preset-change";
const DEFAULT_STYLE_PRESET: VisualStylePreset = "nitro-heatmap";

export const VISUAL_STYLE_OPTIONS: ReadonlyArray<{
  id: VisualStylePreset;
  label: string;
  subtitleId: string;
  subtitleEn: string;
  swatchGradient: string;
  themeColor: string;
}> = [
  {
    id: "nitro-heatmap",
    label: "Nitro Heatmap",
    subtitleId: "Silver Chrome + blur heatmap Nitro halus & tekstur grain",
    subtitleEn: "Silver Chrome + smooth Nitro heatmap blur & grain texture",
    swatchGradient:
      "linear-gradient(135deg, #FF3D00 0%, #FF7A1F 48%, #DCE2EC 82%, #F5F7FA 100%)",
    themeColor: "#eceff4",
  },
  {
    id: "chrome-core",
    label: "Silver Chrome",
    subtitleId: "Dominan metalik Silver Chrome + aksen inti Nitro Orange",
    subtitleEn: "Brushed Silver Chrome plates + sharp Nitro Orange core",
    swatchGradient:
      "linear-gradient(135deg, #CFD7E3 0%, #F5F8FC 45%, #B8C2D1 72%, #FF4D00 100%)",
    themeColor: "#e4e9f1",
  },
  {
    id: "thermal-aura",
    label: "Thermal Flare",
    subtitleId: "Eksplorasi gradien infrared heatmap lebih intens & hangat",
    subtitleEn: "Richer atmospheric infrared heatmap bloom & chrome glass",
    swatchGradient:
      "linear-gradient(135deg, #FFE08A 0%, #FF5E00 46%, #D93800 76%, #DCE3ED 100%)",
    themeColor: "#f3e6df",
  },
  {
    id: "monochrome",
    label: "Monochrome",
    subtitleId: "Palet netral monokrom awal (#f6f6f4)",
    subtitleEn: "Original clean neutral monochrome (#f6f6f4)",
    swatchGradient: "linear-gradient(135deg, #18181b 0%, #71717a 50%, #f6f6f4 100%)",
    themeColor: "#f6f6f4",
  },
];

function isValidPreset(val: unknown): val is VisualStylePreset {
  return (
    val === "nitro-heatmap" ||
    val === "chrome-core" ||
    val === "thermal-aura" ||
    val === "monochrome"
  );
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
  document.documentElement.dataset.stylePreset = preset;
  const opt =
    VISUAL_STYLE_OPTIONS.find((o) => o.id === preset) ?? VISUAL_STYLE_OPTIONS[0];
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

  return (
    <div ref={containerRef} className="dashboard-nav-boxed relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose visual style"
        title={isId ? "Uji palet warna & tekstur" : "Test color palette & texture"}
        className={`h-8 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold active:scale-95 transition cursor-pointer ${
          light
            ? "bg-black/35 hover:bg-black/50 border-white/25 text-white backdrop-blur-md"
            : "bg-white/90 hover:bg-white border-zinc-300/80 text-zinc-900 shadow-2xs"
        }`}
      >
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
          style={{ backgroundImage: currentOpt.swatchGradient }}
        />
        <span className="hidden sm:inline">{currentOpt.label}</span>
        <span className="sm:hidden">Style</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isId ? "Pilih style palet" : "Select palette style"}
          className="dashboard-nav-boxed absolute right-0 top-[calc(100%+0.5rem)] w-72 rounded-2xl bg-white/95 backdrop-blur-xl border border-zinc-200/90 shadow-2xl p-2 z-[75] animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-zinc-100">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF4D00]" />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-700">
                {isId ? "Uji Style Palet" : "Style Lab"}
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">Live</span>
          </div>

          <div className="pt-1.5 space-y-1">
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
                  className={`w-full p-2.5 rounded-xl text-left flex items-center gap-2.5 transition cursor-pointer ${
                    active
                      ? "bg-zinc-950 text-white"
                      : "hover:bg-zinc-100/90 text-zinc-900"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-lg shrink-0 border border-black/10 shadow-2xs"
                    style={{ backgroundImage: opt.swatchGradient }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-geometric font-semibold truncate">
                        {opt.label}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#FF6A00] shrink-0" />}
                    </div>
                    <p
                      className={`text-[10px] leading-snug line-clamp-1 mt-0.5 ${
                        active ? "text-zinc-300" : "text-zinc-500"
                      }`}
                    >
                      {isId ? opt.subtitleId : opt.subtitleEn}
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
