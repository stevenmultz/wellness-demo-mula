import { BrandLogo } from "@/components/common/BrandLogo";

/**
 * Instant zero-blocking skeleton shell rendered while /dashboard streams SSR data.
 * Matches the current Home tab layout and adapts cleanly to Dark/Light theme.
 */
export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        backgroundColor: "var(--app-bg, #08090b)",
        color: "var(--foreground, #f4f4f5)",
      }}
      className="member-dashboard-unboxed min-h-screen flex flex-col relative overflow-x-clip font-sans text-zinc-900 dark:text-zinc-100"
    >
      {/* Top Seamless Header Skeleton */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 90,
          width: "100%",
          paddingTop: "env(safe-area-inset-top, 0px)",
          backgroundColor: "transparent",
        }}
        className="fixed top-0 left-0 right-0 z-[90] w-full bg-transparent"
      >
        <div
          style={{
            maxWidth: "64rem",
            margin: "0 auto",
            padding: "8px 16px",
            minHeight: "56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
          className="max-w-5xl mx-auto px-4 sm:px-8 min-h-14 py-2 flex items-center justify-between gap-3"
        >
          <BrandLogo size="md" tone="auto" />
          <div className="h-8 w-8 skeleton-block" />
        </div>
      </header>

      {/* Main Content Skeleton matching current Home widget hierarchy */}
      <main
        style={{
          paddingTop: "calc(4.5rem + env(safe-area-inset-top, 0px))",
          paddingBottom: "calc(5.25rem + env(safe-area-inset-bottom, 0px))",
          paddingLeft: "16px",
          paddingRight: "16px",
          maxWidth: "64rem",
          width: "100%",
          margin: "0 auto",
          flex: "1 1 0%",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
        className="max-w-5xl mx-auto px-4 sm:px-8 flex-1 w-full flex flex-col home-stack"
      >
        {/* 5-Date Strip Skeleton */}
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 skeleton-block" />
          ))}
        </div>

        {/* Greeting Widget Skeleton */}
        <div className="h-[74px] w-full skeleton-block" />

        {/* Centered Wellness Score Widget Skeleton */}
        <div className="w-full p-5 sm:p-6 skeleton-block flex flex-col items-center justify-center">
          <div className="h-44 w-44 skeleton-block opacity-45" />
        </div>

        {/* Streak & Tasks Side-by-Side Skeleton */}
        <div className="home-grid-2">
          <div className="h-[80px] skeleton-block" />
          <div className="h-[80px] skeleton-block" />
        </div>

        {/* Calories Full-Width Skeleton */}
        <div className="h-[92px] w-full skeleton-block" />

        {/* Water & Steps Side-by-Side Skeleton */}
        <div className="home-grid-2">
          <div className="h-[104px] skeleton-block" />
          <div className="h-[104px] skeleton-block" />
        </div>

        {/* Sleep Full-Width Skeleton */}
        <div className="h-[92px] w-full skeleton-block" />

        {/* Coaching CTA & Body Metrics Skeleton */}
        <div className="h-[74px] w-full skeleton-block" />
        <div className="h-[78px] w-full skeleton-block" />
      </main>

      {/* Bottom 4-Tab Dock Skeleton (Theme-aware dark/light) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          backgroundColor: "var(--app-bg, #08090b)",
          paddingBottom: "max(calc(env(safe-area-inset-bottom, 0px) - 16px), 2px)",
        }}
        className="dashboard-nav-boxed fixed bottom-0 left-0 right-0 z-40 bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/70 dark:border-white/10"
      >
        <div className="max-w-md mx-auto px-4 pt-1.5 pb-0.5">
          <div className="h-10 flex items-center gap-1.5">
            <div className="flex-[1.6] h-9 skeleton-block" />
            <div className="flex-1 h-9 skeleton-block opacity-50" />
            <div className="flex-1 h-9 skeleton-block opacity-50" />
            <div className="flex-1 h-9 skeleton-block opacity-50" />
          </div>
        </div>
      </div>
    </div>
  );
}
