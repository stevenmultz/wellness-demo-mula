"use client";

import { useEffect } from "react";

/**
 * Dismisses the single first-byte #zera-pwa-splash immediately on first client frame
 * via CSS class/attribute only (never removing the React-managed node from the DOM).
 */
export function PwaSplashDismiss() {
  useEffect(() => {
    const splash = document.getElementById("zera-pwa-splash");
    if (!splash) return;

    const raf = requestAnimationFrame(() => {
      splash.classList.add("splash-dismissed");
      splash.setAttribute("data-dismissed", "true");
    });

    return () => {
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
