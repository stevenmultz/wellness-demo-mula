"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LocaleToggle } from "@/components/common/LocaleToggle";
import { BrandWordmark, FloatingHeader } from "@/components/common/AppHeader";
import {
  SwipeableDetailPage,
  useDetailPageClose,
} from "@/components/common/SwipeableDetailPage";
import { useTheme } from "@/components/theme/ThemeProvider";
import { BRAND } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";

/**
 * Clean solid Light Theme mobile backdrop extending full-bleed across the entire viewport.
 */
export function PublicMobileBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 lg:hidden pointer-events-none bg-[#FAFAFA] dark:bg-[#08090b]"
    />
  );
}

/**
 * Global seamless top header shared with Dashboard (Light & Dark aware, safe-area flush).
 */
export function PublicTopBrand({ fullWidth = false }: { fullWidth?: boolean }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <FloatingHeader visible fullWidth={fullWidth}>
      <Link
        href="/"
        className="flex items-center text-left group shrink-0"
        title={BRAND.fullName}
      >
        <BrandWordmark light={isDark} />
      </Link>

      <div
        className={`flex items-center text-[11px] sm:text-xs ${
          fullWidth
            ? "lg:bg-[#FAFAFA]/85 lg:dark:bg-[#08090b]/80 lg:backdrop-blur-md lg:px-2.5 lg:py-1"
            : ""
        }`}
      >
        <LocaleToggle className="text-[11px] sm:text-xs" />
      </div>
    </FloatingHeader>
  );
}

/**
 * Consistent spacing shell across every public information page (Light & Dark aware).
 */
export function PublicPageShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const handleClose = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }, [router]);

  return (
    <div
      className={`relative min-h-[100dvh] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white font-sans overflow-x-clip ${
        isDark ? "dark dashboard-dark-canvas" : ""
      }`}
    >
      <PublicMobileBackdrop />

      <SwipeableDetailPage
        onClose={handleClose}
        className="relative min-h-[100dvh] flex flex-col justify-between bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100"
      >
        <PublicTopBrand />

        <div
          style={{ paddingTop: "calc(4.5rem + env(safe-area-inset-top))" }}
          className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-8 pb-4 flex-1 flex flex-col justify-between gap-8 sm:gap-12"
        >
          <main className="my-auto py-4 sm:py-6 w-full space-y-8 sm:space-y-12">
            {children}
          </main>

          <PublicBottomNavbar />
        </div>
      </SwipeableDetailPage>
    </div>
  );
}

/**
 * Compact action row with animated Back to Sign In button.
 */
export function PublicPageActions() {
  const router = useRouter();
  const { t } = useLocale();
  const handleClose = useDetailPageClose(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  });

  return (
    <section
      aria-label="Page navigation actions"
      className="pt-4 flex items-center justify-start"
    >
      <button
        type="button"
        onClick={handleClose}
        className="h-12 px-6 bg-[#ECECEA] dark:bg-white/10 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200/80 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center active:scale-[0.99] transition cursor-pointer"
      >
        <span>{t.common.back}</span>
      </button>
    </section>
  );
}

/**
 * Stacked public footer with copyright at the very bottom.
 */
export function PublicBottomNavbar() {
  return (
    <footer
      style={{
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
      aria-label="Public footer"
      className="w-full pt-4 flex flex-col items-center text-center shrink-0"
    >
      <span className="text-[10px] font-geometric tabular-nums text-zinc-400 dark:text-zinc-500">
        {BRAND.copyright}
      </span>
    </footer>
  );
}
