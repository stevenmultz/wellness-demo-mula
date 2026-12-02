"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/common/BrandLogo";
import { persistIntroSeenClient } from "@/wellness/pwa/intro-carousel";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  MessageSquare,
  Moon,
  Sparkles,
  Users,
  Utensils,
  Video,
} from "lucide-react";

interface IntroOnboardingCarouselProps {
  onComplete: () => void;
}

const SLIDE_COUNT = 3;
const SWIPE_THRESHOLD_PX = 48;

function SlideOneArtwork() {
  const tiles = [
    { label: "Sleep", value: "7h 45m", badge: "GOOD", Icon: Moon },
    { label: "Water", value: "2,250 ml", badge: "90%", Icon: Droplets },
    { label: "Meals", value: "Balanced", badge: "ON TRACK", Icon: Utensils },
    { label: "Steps", value: "8,400", badge: "ACTIVE", Icon: Footprints },
  ] as const;

  return (
    <div
      aria-hidden="true"
      className="w-full rounded-3xl bg-[#F0F0EE] border border-zinc-200/80 p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500">
          Daily Rituals
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white border border-zinc-200/80 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-900">
          <Flame className="w-3 h-3" />
          <span>14d Streak</span>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map(({ label, value, badge, Icon }) => (
          <div
            key={label}
            className="rounded-2xl bg-white border border-zinc-200/70 p-3.5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-[#F0F0EE] text-zinc-900 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-500">
                {badge}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-zinc-500 block">{label}</span>
              <span className="text-base font-mono font-medium tracking-tight text-zinc-950">
                {value}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SlideTwoArtwork() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-3xl bg-[#F0F0EE] border border-zinc-200/80 p-4 sm:p-5 space-y-2.5"
    >
      <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 text-white px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.12em]">
            <Video className="w-3 h-3" />
            <span>Online</span>
          </span>
          <span className="text-[11px] font-mono text-zinc-500">21 Days · Self-Paced</span>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-geometric font-semibold tracking-tight text-zinc-950">
            Morning Mobility & Core Reset
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Guided daily movement unlocked at 00:00 WIB wherever you train.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECECEA] text-zinc-900 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.12em]">
            <CalendarDays className="w-3 h-3" />
            <span>Hybrid</span>
          </span>
          <span className="text-[11px] font-mono text-zinc-500">Scheduled Cohort</span>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-geometric font-semibold tracking-tight text-zinc-950">
            Endurance & Strength Studio Track
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Combine digital daily check-ins with live studio or virtual meetup sessions.
          </p>
        </div>
      </div>
    </div>
  );
}

function SlideThreeArtwork() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-3xl bg-[#F0F0EE] border border-zinc-200/80 p-4 sm:p-5 space-y-2.5"
    >
      <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-zinc-950 text-white flex items-center justify-center text-xs font-mono font-semibold">
              CH
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-950 flex items-center gap-1">
                <span>Coach Hannah</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-zinc-900" />
              </p>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Cohort Check-In
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-zinc-400">Today</span>
        </div>
        <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200/70 px-3.5 py-2.5 text-xs text-zinc-700 leading-relaxed">
          &ldquo;Great hydration consistency this week. Keep today&apos;s Zone-2 run light before tomorrow&apos;s session.&rdquo;
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-zinc-200/70 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#F0F0EE] text-zinc-900 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-950">Community Channel</p>
            <p className="text-[11px] text-zinc-500">Direct coach Q&A & cohort support</p>
          </div>
        </div>
        <MessageSquare className="w-4 h-4 text-zinc-400" />
      </div>
    </div>
  );
}

const SLIDES = [
  {
    stepLabel: "STEP 01 / 03",
    title: "Log your sleep, water, meals, and daily steps.",
    description:
      "Build sustainable daily habits in seconds with clear targets and personal biomarkers.",
    Artwork: SlideOneArtwork,
  },
  {
    stepLabel: "STEP 02 / 03",
    title: "Join our online or hybrid training programs.",
    description:
      "Train anytime with structured daily protocols or join scheduled cohorts with live sessions.",
    Artwork: SlideTwoArtwork,
  },
  {
    stepLabel: "STEP 03 / 03",
    title: "Connect with a supportive community and ask questions directly with your coach.",
    description:
      "Get direct guidance from certified coaches alongside a community moving at your pace.",
    Artwork: SlideThreeArtwork,
  },
] as const;

export function IntroOnboardingCarousel({ onComplete }: IntroOnboardingCarouselProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number; horizontalLocked: boolean | null } | null>(
    null
  );

  // Silent idle background preparation: preload auth gateway chunk, dashboard/onboarding routes,
  // and desktop hero image while Slides 1-3 render cleanly at 60fps.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const preloadResources = () => {
      void import("@/components/auth/AuthModal");
      router.prefetch("/dashboard");
      router.prefetch("/onboarding");
      if (window.innerWidth >= 1024) {
        const img = new window.Image();
        img.src = "/pic.webp";
      }
    };

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(preloadResources, { timeout: 1200 });
      return () => w.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(preloadResources, 180);
    return () => window.clearTimeout(timer);
  }, [router]);

  const finishIntro = useCallback(() => {
    persistIntroSeenClient();
    onComplete();
  }, [onComplete]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      horizontalLocked: null,
    };
    setIsDragging(true);
    setDragOffsetPx(0);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (touchStartRef.current.horizontalLocked === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      touchStartRef.current.horizontalLocked = Math.abs(dx) >= Math.abs(dy);
    }

    if (!touchStartRef.current.horizontalLocked) {
      return;
    }

    // Add gentle edge resistance on first/last slide
    const atBoundary =
      (activeIndex === 0 && dx > 0) || (activeIndex === SLIDE_COUNT - 1 && dx < 0);
    setDragOffsetPx(atBoundary ? dx * 0.25 : dx);
  };

  const handleTouchEnd = () => {
    const state = touchStartRef.current;
    const delta = dragOffsetPx;
    touchStartRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (!state || !state.horizontalLocked) return;

    if (delta <= -SWIPE_THRESHOLD_PX && activeIndex < SLIDE_COUNT - 1) {
      setActiveIndex((prev) => prev + 1);
    } else if (delta >= SWIPE_THRESHOLD_PX && activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" && activeIndex < SLIDE_COUNT - 1) {
      setActiveIndex((prev) => prev + 1);
    } else if (e.key === "ArrowLeft" && activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }
  };

  const isLastSlide = activeIndex === SLIDE_COUNT - 1;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="Welcome to zera.id"
      className="min-h-[100dvh] w-full bg-[#FAFAFA] text-zinc-900 flex flex-col justify-between select-none outline-none overflow-hidden"
    >
      {/* Top Bar: Minimal Brand Logo + Skip */}
      <header
        style={{ paddingTop: "calc(1rem + env(safe-area-inset-top, 0px))" }}
        className="w-full max-w-xl mx-auto px-5 sm:px-8 flex items-center justify-between"
      >
        <BrandLogo size="md" tone="dark" />
        <button
          type="button"
          onClick={finishIntro}
          className="h-9 px-3.5 rounded-full text-xs font-geometric font-semibold text-zinc-500 hover:text-zinc-950 hover:bg-zinc-200/60 active:scale-95 transition cursor-pointer"
        >
          Skip
        </button>
      </header>

      {/* Center Swipeable Viewport */}
      <main
        className="flex-1 w-full max-w-xl mx-auto flex flex-col justify-center overflow-hidden touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          style={{
            transform: `translate3d(calc(${-activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            transition: isDragging ? "none" : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="flex w-full will-change-transform"
        >
          {SLIDES.map(({ stepLabel, title, description, Artwork }, idx) => (
            <section
              key={stepLabel}
              aria-hidden={activeIndex !== idx}
              className="w-full shrink-0 px-5 sm:px-8 py-4 flex flex-col justify-center space-y-6"
            >
              <Artwork />

              <div className="space-y-2.5 text-left">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  <Sparkles className="w-3 h-3 text-zinc-900" />
                  <span>{stepLabel}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-geometric font-medium tracking-tight leading-[1.15] text-zinc-950">
                  {title}
                </h1>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  {description}
                </p>
              </div>
            </section>
          ))}
        </div>
      </main>

      {/* Bottom Controls: Pagination Dots + Next / Final CTA */}
      <footer
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
        className="w-full max-w-xl mx-auto px-5 sm:px-8 pt-3 space-y-5"
      >
        <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Onboarding steps">
          {SLIDES.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={slide.stepLabel}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isCurrent ? "w-7 bg-zinc-950" : "w-2 bg-zinc-300 hover:bg-zinc-400"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            if (isLastSlide) {
              finishIntro();
              return;
            }
            setActiveIndex((prev) => Math.min(SLIDE_COUNT - 1, prev + 1));
          }}
          className="w-full h-12 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 text-xs sm:text-sm font-geometric font-semibold tracking-tight flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
        >
          <span>{isLastSlide ? "Get Started" : "Next"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
