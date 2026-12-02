"use client";

import { useEffect } from "react";

/**
 * Dismisses the single first-byte #zera-pwa-splash immediately on first client frame
 * so route skeletons or page content render right away without a double-loading delay.
 */
export function PwaSplashDismiss() {
  useEffect(() => {
    const splash = document.getElementById("zera-pwa-splash");
    if (!splash) return;

    let removeTimer: ReturnType<typeof setTimeout> | null = null;
    const raf = requestAnimationFrame(() => {
      splash.classList.add("splash-dismissed");
      splash.style.opacity = "0";
      splash.style.pointerEvents = "none";
      removeTimer = setTimeout(() => {
        splash.remove();
      }, 160);
    });

    return () => {
      cancelAnimationFrame(raf);
      if (removeTimer) clearTimeout(removeTimer);
    };
  }, []);

  return null;
}
