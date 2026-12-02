"use client";

export function AuraBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        top: "calc(-1 * env(safe-area-inset-top, 0px))",
        bottom: "calc(-1 * env(safe-area-inset-bottom, 0px))",
      }}
      className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 bg-[#FAFAFA]"
    />
  );
}
