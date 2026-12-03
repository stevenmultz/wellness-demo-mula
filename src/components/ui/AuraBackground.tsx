"use client";

export function AuraBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        top: "calc(-1 * env(safe-area-inset-top, 0px))",
        bottom: "calc(-1 * env(safe-area-inset-bottom, 0px))",
        backgroundColor: "#FAFAFA",
        backgroundImage: [
          "radial-gradient(90% 62% at 50% -8%, rgba(251, 191, 36, 0.22) 0%, rgba(253, 186, 116, 0.12) 38%, transparent 70%)",
          "radial-gradient(60% 50% at 88% 18%, rgba(249, 115, 22, 0.11) 0%, transparent 62%)",
          "radial-gradient(58% 48% at 12% 36%, rgba(253, 224, 71, 0.14) 0%, transparent 60%)",
        ].join(", "),
      }}
      className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0 overflow-hidden"
    >
      {/* Subtle organic dust grain texture */}
      <svg
        className="w-full h-full opacity-[0.045] mix-blend-multiply"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="zera-solar-dust">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#zera-solar-dust)" />
      </svg>
    </div>
  );
}
