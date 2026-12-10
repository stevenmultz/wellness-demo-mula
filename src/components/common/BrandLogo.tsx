import type { CSSProperties } from "react";
import { BRAND } from "@/wellness/brand";

export interface BrandLogoProps {
  /** Visual size preset */
  size?: "sm" | "md" | "lg" | "xl";
  /** Color tone: "auto" adapts to light/dark theme; "light" forces white logo; "dark" forces black logo */
  tone?: "auto" | "light" | "dark";
  /** Optional additional classes */
  className?: string;
  /** Optional inline styles */
  style?: CSSProperties;
}

const SIZE_HEIGHT_PX: Record<NonNullable<BrandLogoProps["size"]>, number> = {
  sm: 14,
  md: 16,
  lg: 19,
  xl: 28,
};

const LOGO_ASPECT_WIDTH = 532;
const LOGO_ASPECT_HEIGHT = 96;

/**
 * Centralized PNG brand wordmark ("ZERA", Wide Heavy Kinetic 13°).
 * Uses static PNG assets from public/ so browser tabs, PWA icons, splash screens,
 * and in-app headers share one identical centered raster asset.
 */
export function BrandLogo({
  size = "md",
  tone = "auto",
  className = "",
  style,
}: BrandLogoProps) {
  const heightPx = SIZE_HEIGHT_PX[size];
  const widthPx =
    Math.round(((heightPx * LOGO_ASPECT_WIDTH) / LOGO_ASPECT_HEIGHT) * 100) /
    100;

  const imgStyle: CSSProperties = {
    height: `${heightPx}px`,
    width: "auto",
    display: "block",
  };

  return (
    <span
      className={`select-none inline-flex items-center justify-center leading-none ${className}`}
      style={style}
    >
      <span className="sr-only">{BRAND.name}</span>
      {tone === "light" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={BRAND.logoLightSrc}
          alt=""
          aria-hidden="true"
          width={widthPx}
          height={heightPx}
          decoding="sync"
          className="block shrink-0 object-contain"
          style={imgStyle}
        />
      ) : tone === "dark" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={BRAND.logoDarkSrc}
          alt=""
          aria-hidden="true"
          width={widthPx}
          height={heightPx}
          decoding="sync"
          className="block shrink-0 object-contain"
          style={imgStyle}
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoDarkSrc}
            alt=""
            aria-hidden="true"
            width={widthPx}
            height={heightPx}
            decoding="sync"
            className="block dark:hidden shrink-0 object-contain"
            style={imgStyle}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoLightSrc}
            alt=""
            aria-hidden="true"
            width={widthPx}
            height={heightPx}
            decoding="sync"
            className="hidden dark:block shrink-0 object-contain"
            style={imgStyle}
          />
        </>
      )}
    </span>
  );
}

export default BrandLogo;
