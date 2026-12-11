import { ZeraSplashWordmark } from "./ZeraSplashWordmark";

export function ZeraLogoLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      data-zera-loading="true"
      className="fixed inset-0 w-full h-full z-50 flex items-center justify-center bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 select-none overflow-hidden"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "var(--app-bg, #08090b)",
        color: "var(--foreground, #f4f4f5)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ZeraSplashWordmark tone="auto" />
      </div>
    </div>
  );
}

export default ZeraLogoLoading;
