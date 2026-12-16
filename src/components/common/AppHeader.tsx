"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/common/BrandLogo";

/**
 * Global ZERA brand wordmark used consistently across Login, Public pages, and Dashboard headers.
 */
export function BrandWordmark({ light = false }: { light?: boolean }) {
  return (
    <BrandLogo
      size="md"
      tone={light ? "light" : "auto"}
      className={light ? "drop-shadow-xs" : ""}
    />
  );
}

/**
 * Global full-width seamless top header bar shared across Login, Public pages, and Dashboard.
 * Extends into top safe-area/notch and adapts cleanly to Light (#FAFAFA) and Dark (#08090b) themes.
 */
export function FloatingHeader({
  visible = true,
  transparent = false,
  fullWidth = false,
  children,
}: {
  visible?: boolean;
  transparent?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const syncScroll = (e?: Event) => {
      const target = e?.target;
      const targetScrollTop =
        target instanceof HTMLElement ? target.scrollTop : 0;
      const next = window.scrollY > 10 || targetScrollTop > 10;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", syncScroll, { capture: true });
  }, []);

  const useGlassBackdrop = !transparent && scrolled;

  return (
    <header
      data-scrolled={useGlassBackdrop ? "true" : "false"}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`fixed top-0 left-0 right-0 z-[90] w-full transition-[transform,opacity,background-color] duration-300 border-0 shadow-none ${
        useGlassBackdrop
          ? "bg-[#FAFAFA]/95 dark:bg-[#08090b] backdrop-blur-md"
          : "bg-transparent"
      } ${
        visible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div
        className={`${
          fullWidth
            ? "w-full px-5 sm:px-8 lg:px-14 xl:px-16"
            : "max-w-5xl mx-auto px-4 sm:px-8"
        } min-h-14 py-2 flex items-center justify-between gap-3`}
      >
        {children}
      </div>
    </header>
  );
}
