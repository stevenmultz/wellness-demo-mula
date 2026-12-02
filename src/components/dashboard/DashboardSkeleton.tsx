import { BrandLogo } from "@/components/common/BrandLogo";

/**
 * Instant zero-blocking skeleton shell rendered while /dashboard streams SSR data.
 * Eliminates the secondary full-screen logo splash and gives immediate structural feedback.
 */
export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="member-dashboard-unboxed min-h-screen flex flex-col relative overflow-x-clip font-sans text-zinc-900"
    >
      {/* Top Seamless Header Skeleton */}
      <header
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className="fixed top-0 left-0 right-0 z-40 w-full bg-transparent"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-8 min-h-14 py-2 flex items-center justify-between gap-3">
          <BrandLogo size="md" tone="auto" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-20 rounded-full skeleton-block" />
            <div className="h-8 w-8 rounded-full skeleton-block" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main
        style={{
          paddingTop: "calc(4.5rem + env(safe-area-inset-top))",
          paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))",
        }}
        className="max-w-5xl mx-auto px-4 sm:px-8 flex-1 w-full flex flex-col space-y-5"
      >
        {/* 5-Date Strip Skeleton */}
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 rounded-2xl skeleton-block" />
          ))}
        </div>

        {/* Buddy Character + User Profile & Streak Skeleton */}
        <div className="flex items-center gap-4 py-2 px-1">
          <div className="w-[84px] h-[84px] rounded-full shrink-0 skeleton-block" />
          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="h-5 w-40 rounded-lg skeleton-block" />
            <div className="flex items-center gap-2">
              <div className="h-6 w-28 rounded-full skeleton-block" />
              <div className="h-6 w-28 rounded-full skeleton-block" />
            </div>
          </div>
        </div>

        {/* Segmented Subtab Skeleton */}
        <div className="h-10 w-full rounded-2xl skeleton-block" />

        {/* Daily Check-In Habit Tiles Skeleton */}
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-2xl skeleton-block" />
          ))}
        </div>

        {/* Bottom My Program Row Skeleton */}
        <div className="h-12 w-full rounded-2xl skeleton-block" />
      </main>

      {/* Bottom 4-Tab Dock Skeleton */}
      <div
        aria-hidden="true"
        style={{
          paddingBottom: "max(calc(env(safe-area-inset-bottom) - 16px), 2px)",
        }}
        className="dashboard-nav-boxed fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-t border-zinc-200/70"
      >
        <div className="max-w-md mx-auto px-4 pt-1.5 pb-0.5">
          <div className="h-10 flex items-center gap-1.5">
            <div className="flex-[1.6] h-9 rounded-xl skeleton-block" />
            <div className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
            <div className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
            <div className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
          </div>
        </div>
      </div>
    </div>
  );
}
