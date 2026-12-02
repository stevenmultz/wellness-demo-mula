"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";
import {
  useVisualStylePreset,
  type VisualStylePreset,
} from "@/components/theme/StylePresetPicker";
import { FillDumbbellIcon } from "../sharedFillIcons";

/**
 * Pure round geometric Buddy character in a strictly fixed frame.
 * Adapts across all 10 Light 60-30-10 Luxury palettes + Monochrome baseline.
 */
const BUDDY_ORB_SPECS: Record<
  Exclude<VisualStylePreset, "monochrome">,
  { stops: [string, string, string, string]; eyeClass: string }
> = {
  "blue-orange": {
    stops: ["#8AB8FF", "#1D58F2", "#1039C2", "#FF6B1A"],
    eyeClass: "bg-white",
  },
  "green-orange": {
    stops: ["#74C69D", "#1D7A4C", "#125232", "#F26419"],
    eyeClass: "bg-white",
  },
  "green-blue": {
    stops: ["#6EE7B7", "#0D6E4F", "#0B5C42", "#1A56DB"],
    eyeClass: "bg-white",
  },
  "orange-silver": {
    stops: ["#FFD8B5", "#FF6A1A", "#E64100", "#9F2B00"],
    eyeClass: "bg-white",
  },
  "red-platinum": {
    stops: ["#FCA5A5", "#EF4444", "#D61F2C", "#88131D"],
    eyeClass: "bg-white",
  },
  "teal-silver": {
    stops: ["#99F6E4", "#00A396", "#00857A", "#134E4A"],
    eyeClass: "bg-white",
  },
  "navy-gold": {
    stops: ["#6478B8", "#24356E", "#1A2752", "#0F1733"],
    eyeClass: "bg-[#F8D87C]",
  },
  "garnet-blue": {
    stops: ["#F472B6", "#B80850", "#8F003B", "#004D98"],
    eyeClass: "bg-white",
  },
  "olive-amber": {
    stops: ["#84A98C", "#355940", "#213929", "#D96B27"],
    eyeClass: "bg-white",
  },
  "coral-ocean": {
    stops: ["#FDA4AF", "#E54453", "#B82837", "#125699"],
    eyeClass: "bg-white",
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
  const orb = !isMonochrome
    ? BUDDY_ORB_SPECS[preset] ?? BUDDY_ORB_SPECS["blue-orange"]
    : null;
  const gradId = `buddy-orb-${preset}`;

  return (
    <div
      className="buddy-bob relative w-[80px] h-[80px] sm:w-[88px] sm:h-[88px] flex items-center justify-center select-none text-[#18181b]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block" focusable="false">
        {orb && (
          <defs>
            <radialGradient id={gradId} cx="33%" cy="27%" r="73%">
              <stop offset="0%" stopColor={orb.stops[0]} />
              <stop offset="32%" stopColor={orb.stops[1]} />
              <stop offset="72%" stopColor={orb.stops[2]} />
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

      {/* GPU-composited eyes */}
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
                orb ? orb.eyeClass : "bg-white"
              }`}
            />
            <span
              className={`block rounded-full w-[8px] h-[11.5px] sm:w-[9px] sm:h-[13px] ${
                orb ? orb.eyeClass : "bg-white"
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
  joinedProgramsCount = 0,
  streakDays = 0,
  graceDaysRemaining = 7,
  onOpenProfile,
  onOpenPrograms,
}: {
  isId: boolean;
  userName?: string | null;
  joinedProgramsCount?: number;
  streakDays?: number;
  graceDaysRemaining?: number;
  onOpenProfile?: () => void;
  onOpenPrograms?: () => void;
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
  const inGraceWindow = streakDays > 0 && graceDaysRemaining < 7;

  return (
    <section
      ref={rootRef}
      className="buddy w-full flex items-center gap-3.5 sm:gap-5 py-2 sm:py-2.5 px-1"
    >
      {/* Strictly Fixed Round Character Frame */}
      <div className="relative w-[84px] h-[84px] sm:w-[94px] sm:h-[94px] shrink-0 flex items-center justify-center">
        <button
          type="button"
          onClick={handlePressBuddy}
          onPointerDown={() => setWincing(true)}
          onPointerUp={() => {
            if (!winceTimerRef.current) setWincing(false);
          }}
          onPointerCancel={() => setWincing(false)}
          aria-label={isId ? "Sentuh karakter Buddy" : "Tap Buddy"}
          className="w-full h-full flex items-center justify-center cursor-pointer outline-none select-none active:scale-[0.82] transition-transform duration-150 ease-out overflow-hidden"
        >
          <div key={pushSeq} className={pushSeq > 0 ? "buddy-push" : ""}>
            <BuddyCharacter wincing={wincing} preset={preset} />
          </div>
        </button>
      </div>

      {/* User Name + Joined Programs Count + 7-Day Grace Streak */}
      <div className="min-w-0 flex-1 space-y-2">
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full text-left min-w-0 group cursor-pointer active:opacity-80 transition"
        >
          <h2 className="text-lg sm:text-xl font-geometric font-semibold tracking-tight text-zinc-950 truncate leading-tight group-hover:opacity-85">
            {displayName}
          </h2>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {/* Joined Programs Count Pill */}
          <button
            type="button"
            onClick={onOpenPrograms}
            className="h-7 px-2.5 rounded-full bg-[#ececea] inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold text-zinc-900 active:scale-95 transition cursor-pointer"
          >
            <FillDumbbellIcon className="w-3.5 h-3.5 shrink-0 text-zinc-700" />
            <span className="font-mono tabular-nums">{joinedProgramsCount}</span>
            <span>
              {isId
                ? "Program"
                : joinedProgramsCount === 1
                  ? "Program"
                  : "Programs"}
            </span>
          </button>

          {/* Active Logging Streak Pill (1-Week Grace Period) */}
          <span
            title={
              isId
                ? "Streak tetap terjaga dengan masa toleransi (grace period) hingga 7 hari"
                : "Streak stays active with a 7-day (1-week) grace period"
            }
            className="h-7 px-2.5 rounded-full bg-[#ececea] inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold text-zinc-900"
          >
            <Flame
              className={`w-3.5 h-3.5 shrink-0 ${
                streakDays > 0 ? "text-orange-500 fill-orange-500" : "text-zinc-400"
              }`}
            />
            <span className="font-mono tabular-nums">{streakDays}</span>
            <span>
              {isId
                ? "Hari Streak"
                : streakDays === 1
                  ? "Day Streak"
                  : "Days Streak"}
            </span>
            {inGraceWindow && (
              <span className="text-[10px] font-mono font-normal text-zinc-500">
                ({graceDaysRemaining}d grace)
              </span>
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
