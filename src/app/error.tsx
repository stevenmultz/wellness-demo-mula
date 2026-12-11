"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import {
  isRecoverableNavigationError,
  markAutoReloadTriggered,
  reloadCurrentPage,
  shouldTriggerAutoReload,
} from "@/wellness/pwa/error-recovery";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const stale = isRecoverableNavigationError(error);
  const [autoReloading] = useState(
    () => stale && typeof window !== "undefined" && shouldTriggerAutoReload()
  );

  useEffect(() => {
    console.error("[AppError Boundary]:", error);
    Sentry.captureException(error);

    if (autoReloading) {
      markAutoReloadTriggered();
      reloadCurrentPage();
    }
  }, [error, autoReloading]);

  if (autoReloading) {
    return (
      <div
        role="status"
        aria-label="Updating"
        className="min-h-screen flex items-center justify-center px-6 bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-900 dark:text-zinc-100 font-sans"
      >
        <div className="w-5 h-5 rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-white animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-900 dark:text-zinc-100 font-sans">
      <div className="max-w-sm w-full text-center space-y-5">
        <div className="w-11 h-11 rounded-2xl bg-zinc-200/80 dark:bg-white/10 text-zinc-900 dark:text-zinc-100 mx-auto flex items-center justify-center">
          <RotateCcw className="w-5 h-5" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white">
            {stale ? "New update available" : "Something went wrong"}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {stale
              ? "The app was just updated. Tap below to refresh and continue right where you left off."
              : "A brief hiccup occurred while loading. Your data is safe — please try again."}
          </p>
        </div>

        <div className="pt-1 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (stale) {
                reloadCurrentPage();
                return;
              }
              reset();
            }}
            className="h-10 px-5 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="h-10 px-5 rounded-full bg-zinc-200/75 text-xs font-semibold text-zinc-800 inline-flex items-center justify-center hover:bg-zinc-300/70 active:scale-95 transition"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
