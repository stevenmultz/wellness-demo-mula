"use client";

import { useEffect } from "react";
import {
  applyVisualStyleToDocument,
  useVisualStylePreset,
  type VisualStylePreset,
} from "@/components/theme/StylePresetPicker";

/**
 * Tileable GPU-cached SVG micro-grain texture (rasterized once at 160x160, 0% scroll cost).
 */
const FINE_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E\")";

interface LightBackdropSpec {
  meshGradient: string;
  grainOpacity: number;
}

/**
 * All-Light 60-30-10 Backdrops:
 * Dominant 60% is crisp pure white / luxury off-white with delicate corner light bloom.
 */
const BACKDROP_BY_PRESET: Record<Exclude<VisualStylePreset, "monochrome">, LightBackdropSpec> = {
  "blue-orange": {
    meshGradient: [
      "radial-gradient(ellipse 75% 48% at 92% 4%, rgba(20, 71, 230, 0.08) 0%, rgba(20, 71, 230, 0) 72%)",
      "radial-gradient(ellipse 70% 44% at 8% 92%, rgba(255, 107, 26, 0.08) 0%, rgba(255, 107, 26, 0) 70%)",
      "linear-gradient(160deg, #ffffff 0%, #fafcff 58%, #f3f7fd 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "green-orange": {
    meshGradient: [
      "radial-gradient(ellipse 75% 48% at 10% 5%, rgba(22, 101, 62, 0.08) 0%, rgba(22, 101, 62, 0) 72%)",
      "radial-gradient(ellipse 72% 45% at 92% 88%, rgba(242, 100, 25, 0.08) 0%, rgba(242, 100, 25, 0) 70%)",
      "linear-gradient(160deg, #ffffff 0%, #fbfbf8 58%, #f4f6f1 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "green-blue": {
    meshGradient: [
      "radial-gradient(ellipse 76% 48% at 12% 6%, rgba(13, 110, 79, 0.08) 0%, rgba(13, 110, 79, 0) 72%)",
      "radial-gradient(ellipse 74% 46% at 90% 88%, rgba(26, 86, 219, 0.08) 0%, rgba(26, 86, 219, 0) 72%)",
      "linear-gradient(160deg, #ffffff 0%, #f8fcfa 58%, #f1f7f6 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "orange-silver": {
    meshGradient: [
      "radial-gradient(ellipse 76% 46% at 90% 5%, rgba(255, 77, 0, 0.09) 0%, rgba(255, 77, 0, 0) 72%)",
      "radial-gradient(ellipse 70% 44% at 10% 90%, rgba(148, 163, 184, 0.10) 0%, rgba(148, 163, 184, 0) 72%)",
      "linear-gradient(160deg, #ffffff 0%, #fafafc 58%, #f2f4f8 100%)",
    ].join(", "),
    grainOpacity: 0.04,
  },
  "red-platinum": {
    meshGradient: [
      "radial-gradient(ellipse 75% 46% at 90% 5%, rgba(214, 31, 44, 0.075) 0%, rgba(214, 31, 44, 0) 72%)",
      "radial-gradient(ellipse 68% 42% at 12% 90%, rgba(100, 116, 139, 0.06) 0%, rgba(100, 116, 139, 0) 70%)",
      "linear-gradient(160deg, #ffffff 0%, #fcfaf8 58%, #f6f2ef 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "teal-silver": {
    meshGradient: [
      "radial-gradient(ellipse 76% 46% at 88% 6%, rgba(0, 133, 122, 0.085) 0%, rgba(0, 133, 122, 0) 72%)",
      "radial-gradient(ellipse 70% 44% at 12% 88%, rgba(100, 116, 139, 0.07) 0%, rgba(100, 116, 139, 0) 72%)",
      "linear-gradient(160deg, #ffffff 0%, #f8fbfb 58%, #f0f6f6 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "navy-gold": {
    meshGradient: [
      "radial-gradient(ellipse 78% 46% at 50% 0%, rgba(197, 146, 43, 0.09) 0%, rgba(197, 146, 43, 0) 72%)",
      "radial-gradient(ellipse 70% 44% at 90% 90%, rgba(26, 39, 82, 0.06) 0%, rgba(26, 39, 82, 0) 70%)",
      "linear-gradient(160deg, #ffffff 0%, #fcfbf7 58%, #f6f3eb 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "garnet-blue": {
    meshGradient: [
      "radial-gradient(ellipse 74% 46% at 90% 6%, rgba(165, 0, 68, 0.07) 0%, rgba(165, 0, 68, 0) 72%)",
      "radial-gradient(ellipse 74% 46% at 10% 90%, rgba(0, 77, 152, 0.075) 0%, rgba(0, 77, 152, 0) 72%)",
      "linear-gradient(160deg, #ffffff 0%, #fbf9fc 58%, #f4f1f8 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "olive-amber": {
    meshGradient: [
      "radial-gradient(ellipse 76% 46% at 14% 6%, rgba(43, 74, 53, 0.075) 0%, rgba(43, 74, 53, 0) 72%)",
      "radial-gradient(ellipse 72% 45% at 88% 88%, rgba(217, 107, 39, 0.08) 0%, rgba(217, 107, 39, 0) 70%)",
      "linear-gradient(160deg, #ffffff 0%, #faf9f5 58%, #f4f1ea 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
  "coral-ocean": {
    meshGradient: [
      "radial-gradient(ellipse 75% 46% at 90% 6%, rgba(229, 68, 83, 0.08) 0%, rgba(229, 68, 83, 0) 72%)",
      "radial-gradient(ellipse 72% 45% at 10% 90%, rgba(18, 86, 153, 0.08) 0%, rgba(18, 86, 153, 0) 72%)",
      "linear-gradient(160deg, #ffffff 0%, #fcf9f8 58%, #f2f6fa 100%)",
    ].join(", "),
    grainOpacity: 0.035,
  },
};

export function AuraBackground() {
  const preset = useVisualStylePreset();

  useEffect(() => {
    applyVisualStyleToDocument(preset);
  }, [preset]);

  if (preset === "monochrome") {
    return (
      <div
        style={{
          top: "calc(-1 * env(safe-area-inset-top, 0px))",
          bottom: "calc(-1 * env(safe-area-inset-bottom, 0px))",
        }}
        className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 bg-[#f6f6f4] transition-colors duration-500"
      />
    );
  }

  const spec = BACKDROP_BY_PRESET[preset] ?? BACKDROP_BY_PRESET["blue-orange"];

  return (
    <div
      aria-hidden="true"
      style={{
        top: "calc(-1 * env(safe-area-inset-top, 0px))",
        bottom: "calc(-1 * env(safe-area-inset-bottom, 0px))",
      }}
      className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0 transition-[background-image] duration-500 ease-out"
        style={{ backgroundImage: spec.meshGradient }}
      />
      <div
        className="absolute inset-0"
        style={{
          opacity: spec.grainOpacity,
          mixBlendMode: "multiply",
          backgroundImage: FINE_GRAIN_URI,
          backgroundSize: "160px 160px",
          backgroundRepeat: "repeat",
        }}
      />
    </div>
  );
}
