"use client";

import { ArrowUpRight } from "lucide-react";

export function CoachingOverviewWidget({
  isId,
  activeCount,
  onClick,
}: {
  isId: boolean;
  activeCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-widget glass-widget-info home-widget-pad w-full hover:opacity-95 flex items-center justify-between gap-4 text-left cursor-pointer"
    >
      <div className="space-y-1.5 min-w-0">
        <span className="home-widget-label">COACHING</span>
        <p className="text-base sm:text-lg font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-snug truncate">
          {activeCount > 0
            ? isId
              ? `${activeCount} Coaching Aktif`
              : `${activeCount} Active Coaching`
            : isId
              ? "Buka Halaman Coaching"
              : "Open Coaching"}
        </p>
      </div>
      <ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
    </button>
  );
}
