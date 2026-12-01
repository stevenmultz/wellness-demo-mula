"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  useVisualStylePreset,
  type VisualStylePreset,
} from "@/components/theme/StylePresetPicker";

/**
 * Pure round geometric Buddy character in a strictly fixed frame.
 * Ultra-low power architecture:
 * - Static single-node <svg><circle /></svg> (cached once as a tiny GPU bitmap, never morphs).
 * - Adapts seamlessly between Nitro Heatmap Orb, Liquid Silver Chrome Sphere, and Monochrome.
 */
const BUDDY_ORB_SPECS: Record<
  Exclude<VisualStylePreset, "monochrome">,
  { stops: [string, string, string, string]; eyeClass: string }
> = {
  "nitro-heatmap": {
    stops: ["#FFE2AD", "#FF8324", "#FF4500", "#B82400"],
    eyeClass: "bg-white",
  },
  "army-champagne": {
    stops: ["#789A82", "#35533F", "#1F3426", "#111F16"],
    eyeClass: "bg-[#F4D993]",
  },
  "rosso-carbon": {
    stops: ["#FF8A80", "#FF1E27", "#D4041C", "#6E000B"],
    eyeClass: "bg-white",
  },
  "cobalt-kingfisher": {
    stops: ["#8AB8FF", "#2364EB", "#0E3B91", "#071E52"],
    eyeClass: "bg-[#FFD8BE]",
  },
  "petronas-silver": {
    stops: ["#FFFFFF", "#C6D5DF", "#7B8E9C", "#394854"],
    eyeClass: "bg-[#00F0D8]",
  },
  "madrid-imperial": {
    stops: ["#546199", "#232C56", "#141A38", "#0A0E21"],
    eyeClass: "bg-[#F3CB6E]",
  },
  "blaugrana-velvet": {
    stops: ["#FF6E9C", "#B8004C", "#3B2078", "#0A2A6E"],
    eyeClass: "bg-[#FFE169]",
  },
};

const BuddyCharacter = memo(function BuddyCharacter({
  wincing,
  preset,
}: {
  wincing: boolean;
  preset: VisualStylePreset;
}) {
  const isMonochrome = preset === "monochrome";
  const orb = !isMonochrome ? BUDDY_ORB_SPECS[preset] : null;
  const gradId = `buddy-orb-${preset}`;

  return (
    <div
      className="buddy-bob relative w-[80px] h-[80px] sm:w-[88px] sm:h-[88px] flex items-center justify-center select-none text-[#18181b] dark:text-zinc-100"
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block" focusable="false">
        {orb && (
          <defs>
            <radialGradient id={gradId} cx="33%" cy="27%" r="73%">
              <stop offset="0%" stopColor={orb.stops[0]} />
              <stop offset="30%" stopColor={orb.stops[1]} />
              <stop offset="68%" stopColor={orb.stops[2]} />
              <stop offset="100%" stopColor={orb.stops[3]} />
            </radialGradient>
          </defs>
        )}
        <circle
          cx="50"
          cy="50"
          r="38"
          fill={orb ? `url(#${gradId})` : "currentColor"}
        />
      </svg>

      {/* GPU-composited eyes (squint briefly when pushed) */}
      <div
        className="absolute inset-x-0 flex items-center justify-center pointer-events-none"
        style={{ top: "43%" }}
      >
        <div className="buddy-look flex items-center justify-center">
          <div
            className="buddy-blink flex items-center justify-center gap-[17px] sm:gap-[19px] transition-transform duration-150"
            style={wincing ? { transform: "scale3d(1.22, 0.22, 1)" } : undefined}
          >
            <span
              className={`block rounded-full w-[8px] h-[11.5px] sm:w-[9px] sm:h-[13px] ${
                orb ? orb.eyeClass : "bg-white dark:bg-zinc-950"
              }`}
            />
            <span
              className={`block rounded-full w-[8px] h-[11.5px] sm:w-[9px] sm:h-[13px] ${
                orb ? orb.eyeClass : "bg-white dark:bg-zinc-950"
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

export function BodyChatHero({
  isId,
  userName,
  userEmail,
  userGender,
  userAge,
  isSubscribed = true,
  activeProgramsCount = 0,
  onOpenProfile,
}: {
  isId: boolean;
  userName?: string | null;
  userEmail?: string | null;
  userGender?: string | null;
  userAge?: number | null;
  isSubscribed?: boolean;
  activeProgramsCount?: number;
  onOpenProfile?: () => void;
}) {
  const preset = useVisualStylePreset();
  const [pushSeq, setPushSeq] = useState(0);
  const [wincing, setWincing] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const winceTimerRef = useRef<number | null>(null);
  const inViewportRef = useRef(true);

  useEffect(
    () => () => {
      if (winceTimerRef.current) window.clearTimeout(winceTimerRef.current);
    },
    []
  );

  // Visibility & viewport gate: pauses CSS compositor animations when off-screen or backgrounded.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const syncVisibility = () => {
      const docHidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      const active = inViewportRef.current && !docHidden;
      el.dataset.paused = active ? "false" : "true";
    };
    syncVisibility();

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([entry]) => {
        inViewportRef.current = entry.isIntersecting;
        syncVisibility();
      });
      io.observe(el);
    }
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  const handlePressBuddy = useCallback(() => {
    setPushSeq((prev) => prev + 1);
    setWincing(true);
    if (winceTimerRef.current) window.clearTimeout(winceTimerRef.current);
    winceTimerRef.current = window.setTimeout(() => {
      setWincing(false);
    }, 300);
  }, []);

  const displayName = (userName || "Member").trim() || "Member";
  const metaParts = [
    userGender || null,
    typeof userAge === "number" && userAge > 0
      ? isId
        ? `${userAge} thn`
        : `${userAge} yrs`
      : null,
    activeProgramsCount > 0
      ? isId
        ? `${activeProgramsCount} Program Aktif`
        : `${activeProgramsCount} Active ${activeProgramsCount === 1 ? "Program" : "Programs"}`
      : isSubscribed
        ? isId
          ? "Member Aktif"
          : "Active Member"
        : isId
          ? "Akun Gratis"
          : "Free Account",
  ].filter(Boolean);

  return (
    <section
      ref={rootRef}
      className="buddy w-full flex items-center gap-3.5 sm:gap-5 py-2.5 sm:py-3 px-1"
    >
      {/* Strictly Fixed Round Character Frame */}
      <div className="w-[88px] h-[88px] sm:w-[98px] sm:h-[98px] shrink-0 flex items-center justify-center overflow-hidden">
        <button
          type="button"
          onClick={handlePressBuddy}
          onPointerDown={() => setWincing(true)}
          onPointerUp={() => {
            if (!winceTimerRef.current) setWincing(false);
          }}
          onPointerCancel={() => setWincing(false)}
          aria-label={isId ? "Sentuh karakter Buddy" : "Tap Buddy"}
          className="w-full h-full flex items-center justify-center cursor-pointer outline-none select-none active:scale-[0.82] transition-transform duration-150 ease-out"
        >
          <div key={pushSeq} className={pushSeq > 0 ? "buddy-push" : ""}>
            <BuddyCharacter wincing={wincing} preset={preset} />
          </div>
        </button>
      </div>

      {/* User Profile Details Right Beside Character */}
      <div className="min-w-0 flex-1">
        {onOpenProfile ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full text-left min-w-0 space-y-1 group cursor-pointer active:opacity-80 transition"
          >
            <h2 className="text-lg sm:text-xl font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white truncate leading-tight group-hover:opacity-85">
              {displayName}
            </h2>
            {userEmail && (
              <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
                {userEmail}
              </p>
            )}
            {metaParts.length > 0 && (
              <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate pt-0.5">
                {metaParts.join(" · ")}
              </p>
            )}
          </button>
        ) : (
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg sm:text-xl font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white truncate leading-tight">
              {displayName}
            </h2>
            {userEmail && (
              <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
                {userEmail}
              </p>
            )}
            {metaParts.length > 0 && (
              <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate pt-0.5">
                {metaParts.join(" · ")}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

