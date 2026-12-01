"use client";

import { useEffect } from "react";
import {
  applyVisualStyleToDocument,
  useVisualStylePreset,
  type VisualStylePreset,
} from "@/components/theme/StylePresetPicker";

/**
 * Tileable GPU-cached SVG micro-grain textures (rasterized once at 160x160, 0% scroll cost).
 */
const FINE_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.84' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

const VELVET_STIPPLE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='v'%3E%3CfeTurbulence type='turbulence' baseFrequency='0.62' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23v)' opacity='0.6'/%3E%3C/svg%3E\")";

interface BackdropSpec {
  meshGradient: string;
  patternOverlay: string;
  patternSize?: string;
  patternOpacity: number;
  grainUri: string;
  grainOpacity: number;
  grainBlend: "multiply" | "overlay" | "soft-light";
}

const BACKDROP_BY_PRESET: Record<Exclude<VisualStylePreset, "monochrome">, BackdropSpec> = {
  // 01: McLaren Nitro Aero Thermal × Liquid Silver Chrome (112° Brushed Anodized Metal)
  "nitro-heatmap": {
    meshGradient: [
      "radial-gradient(ellipse 90% 62% at 88% 6%, rgba(255, 198, 108, 0.44) 0%, rgba(255, 106, 20, 0.34) 22%, rgba(255, 69, 0, 0.19) 46%, rgba(255, 122, 48, 0.07) 68%, rgba(255, 122, 48, 0) 88%)",
      "radial-gradient(ellipse 80% 56% at 6% 46%, rgba(255, 88, 16, 0.21) 0%, rgba(255, 136, 56, 0.11) 36%, rgba(255, 168, 102, 0.04) 64%, rgba(255, 168, 102, 0) 86%)",
      "radial-gradient(ellipse 82% 50% at 78% 92%, rgba(255, 98, 24, 0.18) 0%, rgba(206, 216, 230, 0.28) 50%, rgba(206, 216, 230, 0) 84%)",
      "linear-gradient(145deg, #f8fafd 0%, #eaeff6 46%, #dae2ee 100%)",
    ].join(", "),
    patternOverlay:
      "repeating-linear-gradient(112deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 1px, transparent 1px, transparent 5px)",
    patternOpacity: 0.6,
    grainUri: FINE_GRAIN_URI,
    grainOpacity: 0.085,
    grainBlend: "multiply",
  },

  // 02: Aston Martin Army Olive × Champagne Gold & Savanna Limestone (Ripstop Crosshatch Weave)
  "army-champagne": {
    meshGradient: [
      "radial-gradient(ellipse 88% 60% at 14% 8%, rgba(212, 172, 90, 0.34) 0%, rgba(198, 156, 71, 0.18) 32%, rgba(198, 156, 71, 0.05) 62%, rgba(198, 156, 71, 0) 86%)",
      "radial-gradient(ellipse 86% 62% at 88% 36%, rgba(45, 76, 56, 0.22) 0%, rgba(62, 96, 73, 0.12) 38%, rgba(62, 96, 73, 0.04) 66%, rgba(62, 96, 73, 0) 88%)",
      "radial-gradient(ellipse 78% 52% at 32% 92%, rgba(56, 86, 65, 0.16) 0%, rgba(198, 156, 71, 0.10) 48%, rgba(198, 156, 71, 0) 82%)",
      "linear-gradient(160deg, #f5f3ec 0%, #ebe7dc 50%, #e1dccf 100%)",
    ].join(", "),
    patternOverlay: [
      "repeating-linear-gradient(0deg, rgba(36, 56, 42, 0.035) 0px, rgba(36, 56, 42, 0.035) 1px, transparent 1px, transparent 8px)",
      "repeating-linear-gradient(90deg, rgba(36, 56, 42, 0.035) 0px, rgba(36, 56, 42, 0.035) 1px, transparent 1px, transparent 8px)",
    ].join(", "),
    patternOpacity: 0.85,
    grainUri: FINE_GRAIN_URI,
    grainOpacity: 0.08,
    grainBlend: "multiply",
  },

  // 03: Scuderia Ferrari Rosso Corsa × Forged Carbon Obsidian (45° Twill Carbon Weave)
  "rosso-carbon": {
    meshGradient: [
      "radial-gradient(ellipse 86% 56% at 88% 6%, rgba(255, 42, 31, 0.34) 0%, rgba(225, 6, 0, 0.22) 28%, rgba(145, 5, 16, 0.10) 56%, rgba(145, 5, 16, 0) 84%)",
      "radial-gradient(ellipse 78% 52% at 8% 68%, rgba(217, 4, 41, 0.20) 0%, rgba(138, 8, 22, 0.09) 44%, rgba(138, 8, 22, 0) 78%)",
      "radial-gradient(ellipse 70% 42% at 65% 96%, rgba(255, 56, 36, 0.16) 0%, rgba(255, 56, 36, 0) 72%)",
      "linear-gradient(160deg, #13141a 0%, #0b0c10 48%, #08080b 100%)",
    ].join(", "),
    patternOverlay: [
      "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px)",
      "repeating-linear-gradient(-45deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 2px, transparent 2px, transparent 6px)",
    ].join(", "),
    patternOpacity: 0.9,
    grainUri: VELVET_STIPPLE_URI,
    grainOpacity: 0.12,
    grainBlend: "overlay",
  },

  // 04: NY Knicks × Common Kingfisher (Aegean Royal Blue + Sunset Mandarin + Athletic Court Micro-Mesh)
  "cobalt-kingfisher": {
    meshGradient: [
      "radial-gradient(ellipse 88% 60% at 12% 8%, rgba(24, 88, 218, 0.30) 0%, rgba(30, 92, 230, 0.17) 30%, rgba(66, 133, 244, 0.06) 58%, rgba(66, 133, 244, 0) 84%)",
      "radial-gradient(ellipse 84% 58% at 90% 78%, rgba(245, 106, 28, 0.28) 0%, rgba(255, 142, 66, 0.14) 36%, rgba(255, 178, 120, 0.05) 64%, rgba(255, 178, 120, 0) 88%)",
      "radial-gradient(ellipse 68% 46% at 86% 12%, rgba(245, 106, 28, 0.14) 0%, rgba(245, 106, 28, 0) 72%)",
      "linear-gradient(150deg, #f6f9fe 0%, #eaf1fb 48%, #dde7f6 100%)",
    ].join(", "),
    patternOverlay:
      "radial-gradient(circle, rgba(15, 61, 145, 0.075) 1px, transparent 1px)",
    patternSize: "14px 14px",
    patternOpacity: 0.75,
    grainUri: FINE_GRAIN_URI,
    grainOpacity: 0.07,
    grainBlend: "multiply",
  },

  // 05: Mercedes-AMG F1 Silver Arrow × Petronas Butterfly Teal (Telemetry CAD Micro-Grid)
  "petronas-silver": {
    meshGradient: [
      "radial-gradient(ellipse 90% 58% at 84% 10%, rgba(0, 210, 190, 0.28) 0%, rgba(0, 161, 155, 0.16) 32%, rgba(0, 161, 155, 0.05) 60%, rgba(0, 161, 155, 0) 85%)",
      "radial-gradient(ellipse 80% 52% at 14% 45%, rgba(184, 202, 216, 0.16) 0%, rgba(132, 156, 174, 0.07) 45%, rgba(132, 156, 174, 0) 80%)",
      "radial-gradient(ellipse 75% 48% at 70% 92%, rgba(0, 210, 190, 0.18) 0%, rgba(0, 210, 190, 0) 76%)",
      "linear-gradient(155deg, #161f26 0%, #0e1419 52%, #090d11 100%)",
    ].join(", "),
    patternOverlay: [
      "linear-gradient(to right, rgba(186, 214, 224, 0.045) 1px, transparent 1px)",
      "linear-gradient(to bottom, rgba(186, 214, 224, 0.045) 1px, transparent 1px)",
    ].join(", "),
    patternSize: "26px 26px",
    patternOpacity: 0.9,
    grainUri: FINE_GRAIN_URI,
    grainOpacity: 0.11,
    grainBlend: "overlay",
  },

  // 06: Real Madrid Imperial Ivory × Crown Gold & Orchid Silk (Horology Sunburst Sheen)
  "madrid-imperial": {
    meshGradient: [
      "radial-gradient(ellipse 92% 58% at 50% 0%, rgba(227, 185, 89, 0.36) 0%, rgba(200, 155, 60, 0.18) 32%, rgba(200, 155, 60, 0.05) 62%, rgba(200, 155, 60, 0) 86%)",
      "radial-gradient(ellipse 76% 52% at 92% 78%, rgba(28, 36, 72, 0.11) 0%, rgba(28, 36, 72, 0.04) 48%, rgba(28, 36, 72, 0) 80%)",
      "radial-gradient(ellipse 70% 48% at 8% 62%, rgba(218, 176, 84, 0.16) 0%, rgba(218, 176, 84, 0) 76%)",
      "linear-gradient(165deg, #fdfcf8 0%, #f7f3e8 52%, #efe9da 100%)",
    ].join(", "),
    patternOverlay:
      "repeating-linear-gradient(125deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 1px, rgba(200, 155, 60, 0.03) 2px, transparent 6px)",
    patternOpacity: 0.75,
    grainUri: FINE_GRAIN_URI,
    grainOpacity: 0.065,
    grainBlend: "multiply",
  },

  // 07: FC Barcelona Blaugrana × Velvet Hummingbird & Dahlia (Dual-Core Garnet/Sapphire Nebula)
  "blaugrana-velvet": {
    meshGradient: [
      "radial-gradient(ellipse 88% 60% at 88% 12%, rgba(196, 12, 78, 0.38) 0%, rgba(165, 0, 68, 0.22) 32%, rgba(165, 0, 68, 0.07) 60%, rgba(165, 0, 68, 0) 86%)",
      "radial-gradient(ellipse 88% 62% at 10% 38%, rgba(0, 92, 184, 0.36) 0%, rgba(0, 77, 152, 0.20) 34%, rgba(0, 77, 152, 0.06) 64%, rgba(0, 77, 152, 0) 88%)",
      "radial-gradient(ellipse 68% 42% at 52% 96%, rgba(237, 187, 0, 0.16) 0%, rgba(165, 0, 68, 0.10) 45%, rgba(165, 0, 68, 0) 80%)",
      "linear-gradient(160deg, #15142b 0%, #0d1021 52%, #090a16 100%)",
    ].join(", "),
    patternOverlay:
      "repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.028) 0px, rgba(255, 255, 255, 0.028) 1px, transparent 1px, transparent 7px)",
    patternOpacity: 0.85,
    grainUri: VELVET_STIPPLE_URI,
    grainOpacity: 0.13,
    grainBlend: "overlay",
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
        className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 bg-[#f6f6f4] dark:bg-[#0e0e0e] transition-colors duration-500"
      />
    );
  }

  const spec = BACKDROP_BY_PRESET[preset] ?? BACKDROP_BY_PRESET["nitro-heatmap"];

  return (
    <div
      aria-hidden="true"
      style={{
        top: "calc(-1 * env(safe-area-inset-top, 0px))",
        bottom: "calc(-1 * env(safe-area-inset-bottom, 0px))",
      }}
      className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 overflow-hidden"
    >
      {/* Layer 1: Smooth Multi-Stop Luxury Sport × Biomimetic Heatmap */}
      <div
        className="absolute inset-0 transition-[background-image] duration-500 ease-out"
        style={{ backgroundImage: spec.meshGradient }}
      />

      {/* Layer 2: Bespoke Material Weave / Telemetry / Brushed Sheen */}
      <div
        className="absolute inset-0"
        style={{
          opacity: spec.patternOpacity,
          backgroundImage: spec.patternOverlay,
          backgroundSize: spec.patternSize || "auto",
        }}
      />

      {/* Layer 3: Fine Tactile Grain */}
      <div
        className="absolute inset-0"
        style={{
          opacity: spec.grainOpacity,
          mixBlendMode: spec.grainBlend,
          backgroundImage: spec.grainUri,
          backgroundSize: "160px 160px",
          backgroundRepeat: "repeat",
        }}
      />
    </div>
  );
}
