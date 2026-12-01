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
const BuddyCharacter = memo(function BuddyCharacter({
  wincing,
  preset,
}: {
  wincing: boolean;
  preset: VisualStylePreset;
}) {
  const isMonochrome = preset === "monochrome";
  const isChromeSphere = preset === "chrome-core";

  return (
    <div
      className="buddy-bob relative w-[80px] h-[80px] sm:w-[88px] sm:h-[88px] flex items-center justify-center select-none text-[#18181b] dark:text-zinc-100"
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block" focusable="false">
        {!isMonochrome && (
          <defs>
            <radialGradient id="buddy-nitro-orb" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFE1A8" />
              <stop offset="28%" stopColor="#FF8524" />
              <stop offset="66%" stopColor="#FF4800" />
              <stop offset="100%" stopColor="#C92B00" />
            </radialGradient>
            <radialGradient id="buddy-chrome-orb" cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="36%" stopColor="#E3E9F2" />
              <stop offset="74%" stopColor="#AAB6C8" />
              <stop offset="100%" stopColor="#6D7A8F" />
            </radialGradient>
          </defs>
        )}
        <circle
          cx="50"
          cy="50"
          r="38"
          fill={
            isMonochrome
              ? "currentColor"
              : isChromeSphere
                ? "url(#buddy-chrome-orb)"
                : "url(#buddy-nitro-orb)"
          }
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
                isChromeSphere
                  ? "bg-[#FF4500]"
                  : "bg-white dark:bg-zinc-950"
              }`}
            />
            <span
              className={`block rounded-full w-[8px] h-[11.5px] sm:w-[9px] sm:h-[13px] ${
                isChromeSphere
                  ? "bg-[#FF4500]"
                  : "bg-white dark:bg-zinc-950"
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

