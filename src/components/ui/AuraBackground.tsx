"use client";

import { useEffect } from "react";
import {
  applyVisualStyleToDocument,
  useVisualStylePreset,
} from "@/components/theme/StylePresetPicker";

/**
 * Seamless 180x180 SVG fractalNoise + fine brushed anodized grain data URI.
 * Rasterized once by the browser into a tiny GPU texture tile (0% scroll repaint cost).
 */
const GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.52'/%3E%3C/svg%3E\")";

export function AuraBackground() {
  const preset = useVisualStylePreset();

  useEffect(() => {
    applyVisualStyleToDocument(preset);
  }, [preset]);

  if (preset === "monochrome") {
    return (
      <div className="fixed inset-0 pointer-events-none z-0 bg-[#f6f6f4] dark:bg-[#0e0e0e] transition-colors duration-500" />
    );
  }

  const gradientStyle =
    preset === "chrome-core"
      ? [
          // Concentrated top-center Nitro Orange thermal bloom over dominant Brushed Silver Chrome
          "radial-gradient(ellipse 76% 48% at 52% 4%, rgba(255, 94, 20, 0.24) 0%, rgba(255, 118, 42, 0.14) 30%, rgba(255, 152, 82, 0.05) 58%, rgba(255, 152, 82, 0) 82%)",
          "radial-gradient(ellipse 68% 46% at 92% 76%, rgba(255, 77, 0, 0.14) 0%, rgba(255, 122, 36, 0.06) 44%, rgba(255, 122, 36, 0) 76%)",
          // Specular Silver Chrome diagonal sheen
          "linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(232, 238, 246, 0.45) 36%, rgba(203, 212, 226, 0.65) 68%, rgba(244, 247, 252, 0.9) 100%)",
          "linear-gradient(180deg, #eef2f7 0%, #dde4ee 52%, #e9eef5 100%)",
        ].join(", ")
      : preset === "thermal-aura"
        ? [
            // Rich FLIR-inspired multi-stop smooth infrared heatmap blur
            "radial-gradient(ellipse 92% 64% at 88% 8%, rgba(255, 216, 122, 0.56) 0%, rgba(255, 120, 28, 0.44) 24%, rgba(255, 69, 0, 0.28) 48%, rgba(255, 110, 48, 0.11) 70%, rgba(255, 110, 48, 0) 90%)",
            "radial-gradient(ellipse 84% 60% at 8% 48%, rgba(255, 82, 12, 0.30) 0%, rgba(255, 134, 54, 0.18) 34%, rgba(255, 174, 108, 0.07) 62%, rgba(255, 174, 108, 0) 86%)",
            "radial-gradient(ellipse 78% 52% at 72% 92%, rgba(255, 102, 24, 0.24) 0%, rgba(255, 148, 72, 0.11) 42%, rgba(255, 148, 72, 0) 78%)",
            "linear-gradient(160deg, #f6f7fa 0%, #e7ecf3 48%, #dbe2ed 100%)",
          ].join(", ")
        : [
            // Default "nitro-heatmap": Balanced Smooth Nitro Orange Heatmap Blur x Liquid Silver Chrome
            "radial-gradient(ellipse 90% 62% at 88% 6%, rgba(255, 194, 102, 0.42) 0%, rgba(255, 106, 20, 0.32) 22%, rgba(255, 69, 0, 0.18) 46%, rgba(255, 122, 48, 0.07) 68%, rgba(255, 122, 48, 0) 88%)",
            "radial-gradient(ellipse 80% 56% at 6% 44%, rgba(255, 88, 16, 0.20) 0%, rgba(255, 136, 56, 0.11) 36%, rgba(255, 168, 102, 0.04) 64%, rgba(255, 168, 102, 0) 86%)",
            "radial-gradient(ellipse 82% 50% at 78% 92%, rgba(255, 98, 24, 0.18) 0%, rgba(212, 220, 232, 0.24) 48%, rgba(212, 220, 232, 0) 82%)",
            "linear-gradient(145deg, #f7f9fc 0%, #eaeff6 46%, #dce3ee 100%)",
          ].join(", ");

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Layer 1: Smooth Multi-Stop Nitro Heatmap x Silver Chrome Mesh */}
      <div
        className="absolute inset-0 transition-[background-image] duration-500 ease-out"
        style={{ backgroundImage: gradientStyle }}
      />

      {/* Layer 2: Subtle Brushed Chrome Metallic Specular Sheen */}
      <div
        className="absolute inset-0 opacity-55"
        style={{
          backgroundImage:
            "repeating-linear-gradient(112deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 5px)",
        }}
      />

      {/* Layer 3: Fine Tactile Analog Grain Texture */}
      <div
        className="absolute inset-0 opacity-[0.085] mix-blend-multiply"
        style={{
          backgroundImage: GRAIN_DATA_URI,
          backgroundSize: "160px 160px",
          backgroundRepeat: "repeat",
        }}
      />
    </div>
  );
}
