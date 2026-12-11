import { BrandLogo } from "@/components/common/BrandLogo";

/**
 * Instant zero-blocking skeleton shell rendered while /dashboard streams SSR data.
 * Carries inline critical geometry so Frame 1 paints visibly before external CSS arrives.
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
          zIndex: 40,
          width: "100%",
          paddingTop: "env(safe-area-inset-top, 0px)",
          backgroundColor: "transparent",
        }}
        className="fixed top-0 left-0 right-0 z-40 w-full bg-transparent"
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
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }} className="flex items-center gap-2">
            <div style={{ height: "32px", width: "80px", borderRadius: "9999px" }} className="h-8 w-20 rounded-full skeleton-block" />
            <div style={{ height: "32px", width: "32px", borderRadius: "9999px" }} className="h-8 w-8 rounded-full skeleton-block" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main
        style={{
          paddingTop: "calc(4.5rem + env(safe-area-inset-top, 0px))",
          paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))",
          paddingLeft: "16px",
          paddingRight: "16px",
          maxWidth: "64rem",
          width: "100%",
          margin: "0 auto",
          flex: "1 1 0%",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
        className="max-w-5xl mx-auto px-4 sm:px-8 flex-1 w-full flex flex-col space-y-5"
      >
        {/* 5-Date Strip Skeleton */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
            gap: "8px",
          }}
          className="grid grid-cols-5 gap-2"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              style={{ height: "56px", borderRadius: "16px" }}
              className="h-14 rounded-2xl skeleton-block"
            />
          ))}
        </div>

        {/* Greeting + Centered Health Percentage + Profile & Streak Skeleton */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            padding: "12px 4px",
          }}
          className="flex flex-col items-center gap-3 py-3 px-1"
        >
          <div style={{ height: "20px", width: "128px", borderRadius: "9999px" }} className="h-5 w-32 rounded-full skeleton-block" />
          <div style={{ height: "52px", width: "112px", borderRadius: "16px" }} className="h-13 w-28 rounded-2xl skeleton-block" />
          <div style={{ height: "6px", width: "144px", borderRadius: "9999px" }} className="h-1.5 w-36 rounded-full skeleton-block" />
          <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "2px" }} className="flex items-center gap-2 pt-0.5">
            <div style={{ height: "28px", width: "104px", borderRadius: "9999px" }} className="h-7 w-26 rounded-full skeleton-block" />
            <div style={{ height: "28px", width: "112px", borderRadius: "9999px" }} className="h-7 w-28 rounded-full skeleton-block" />
          </div>
        </div>

        {/* Segmented Subtab Skeleton */}
        <div style={{ height: "40px", width: "100%", borderRadius: "16px" }} className="h-10 w-full rounded-2xl skeleton-block" />

        {/* Daily Check-In Habit Tiles Skeleton */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "12px",
          }}
          className="grid grid-cols-2 gap-3"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              style={{ height: "112px", borderRadius: "16px" }}
              className="h-28 rounded-2xl skeleton-block"
            />
          ))}
        </div>

        {/* Bottom My Program Row Skeleton */}
        <div style={{ height: "48px", width: "100%", borderRadius: "16px" }} className="h-12 w-full rounded-2xl skeleton-block" />
      </main>

      {/* Bottom 4-Tab Dock Skeleton */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          borderTop: "1px solid rgba(228, 228, 231, 0.7)",
          paddingBottom: "max(calc(env(safe-area-inset-bottom, 0px) - 16px), 2px)",
        }}
        className="dashboard-nav-boxed fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-t border-zinc-200/70"
      >
        <div style={{ maxWidth: "28rem", margin: "0 auto", padding: "6px 16px 2px" }} className="max-w-md mx-auto px-4 pt-1.5 pb-0.5">
          <div style={{ height: "40px", display: "flex", alignItems: "center", gap: "6px" }} className="h-10 flex items-center gap-1.5">
            <div style={{ flex: 1.6, height: "36px", borderRadius: "12px" }} className="flex-[1.6] h-9 rounded-xl skeleton-block" />
            <div style={{ flex: 1, height: "36px", borderRadius: "12px", opacity: 0.5 }} className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
            <div style={{ flex: 1, height: "36px", borderRadius: "12px", opacity: 0.5 }} className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
            <div style={{ flex: 1, height: "36px", borderRadius: "12px", opacity: 0.5 }} className="flex-1 h-9 rounded-xl skeleton-block opacity-50" />
          </div>
        </div>
      </div>
    </div>
  );
}
