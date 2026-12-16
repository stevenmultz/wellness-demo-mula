"use client";

import { useMemo, useState } from "react";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { Loader2, MapPin } from "lucide-react";
import { resolvePublicBadge } from "@/wellness/utils/timeline";
import { buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { ProgramTermChapter } from "@/wellness/utils/json";
import { formatIdr } from "./shared";

export interface DetailDay {
  dayNumber: number;
  title: string;
  dayType: string;
  onsiteVenue: string | null;
  onsiteSchedule: string | null;
  meetupLink: string | null;
  mapLink?: string | null;
  eventTitle?: string | null;
  eventHost?: string | null;
  eventDetails?: string | null;
  videoUrl: string | null;
  mealRecommendation: string | null;
  unlockDate?: string;
}

export interface DetailProgram {
  id: string;
  title: string;
  batchNumber?: number | null;
  slug?: string;
  description: string;
  coverImage?: string | null;
  introVideoUrl?: string | null;
  equipment?: string | null;
  coachName: string;
  coachTitle?: string | null;
  organizationName?: string | null;
  organizationLogo?: string | null;
  organizationVerified?: boolean;
  category?: string;
  difficultyLevel?: string;
  dailyCommitment?: string | null;
  durationDays?: number;
  actualPrice?: number;
  discountPercentage?: number;
  price: number;
  maxQuota: number;
  enrolledCount: number;
  locationType?: string;
  city?: string | null;
  venueAddress?: string | null;
  communityLink?: string | null;
  status?: string;
  registrationOpenDate?: string | Date | null;
  registrationDeadline?: string | Date | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  dayCount?: number;
  targetState?: string | null;
  methodology?: string | null;
  expectedBenefits?: string[];
  scientificReferences?: Array<{ title: string; url?: string }>;
  programGuidelines?: string[];
  customTerms?: string | null;
  termsList?: string[];
  termsChapters?: ProgramTermChapter[];
  days: DetailDay[];
}

function formatLabel(type: string | undefined) {
  return (type || "ONLINE").toUpperCase() === "HYBRID" ? "Hybrid" : "Online";
}

function dayLabel(type: string, isId: boolean) {
  if (type === "REST_DAY") return isId ? "Istirahat" : "Rest";
  if (type === "TRAINING_DAY") return isId ? "Latihan" : "Training";
  return isId ? "Meetup" : "Meetup";
}

export function ProgramDetailView({
  program,
  enrollmentStatus,
  hideHeaderAction: _hideHeaderAction,
  isEnrolling = false,
  onClose,
  onOpenPlan,
  onEnroll,
}: {
  program: DetailProgram;
  enrollmentStatus: "ACTIVE" | "PENDING" | null;
  hideHeaderAction?: boolean;
  isEnrolling?: boolean;
  onClose: () => void;
  onOpenPlan: () => void;
  onEnroll: () => void;
}) {
  void _hideHeaderAction;
  const { locale } = useLocale();
  const isId = locale === "id";
  const isOnline = (program.locationType || "ONLINE").toUpperCase() === "ONLINE";

  const badge =
    resolvePublicBadge({
      status: program.status,
      locationType: program.locationType,
      registrationOpenDate: program.registrationOpenDate,
      registrationDeadline: program.registrationDeadline,
      startDate: program.startDate,
      endDate: program.endDate,
      maxQuota: program.maxQuota,
      enrolledCount: program.enrolledCount,
    }) || "Open Registration";

  const totalDays = program.durationDays || program.dayCount || program.days.length;
  const enrolled = enrollmentStatus === "ACTIVE";
  const actualPrice =
    program.actualPrice && program.actualPrice > program.price
      ? program.actualPrice
      : program.price;
  const discountPct =
    program.discountPercentage && program.discountPercentage > 0
      ? program.discountPercentage
      : actualPrice > program.price && actualPrice > 0
        ? Math.round(((actualPrice - program.price) / actualPrice) * 100)
        : 0;
  const seatsLeft = Math.max(0, program.maxQuota - (program.enrolledCount || 0));

  const relevantDays = useMemo(() => {
    const sorted = [...program.days].sort((a, b) => a.dayNumber - b.dayNumber);
    if (isOnline) return sorted;
    return sorted.filter(
      (d) =>
        d.dayType === "MEETUP_DAY" ||
        d.dayType === "CONNECTION_DAY" ||
        Boolean(d.onsiteVenue) ||
        Boolean(d.onsiteSchedule) ||
        Boolean(d.meetupLink) ||
        Boolean(d.eventTitle)
    );
  }, [program.days, isOnline]);

  const hasMoreDays = relevantDays.length > 5;
  const previewDays = hasMoreDays ? relevantDays.slice(0, 6) : relevantDays;

  const renderPrimaryAction = () => {
    if (enrolled) {
      return (
        <button
          type="button"
          onClick={onOpenPlan}
          className="h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
        >
          {isId ? "Buka Program" : "Open Program"}
        </button>
      );
    }
    if (enrollmentStatus === "PENDING" || badge === "Open Registration") {
      return (
        <button
          type="button"
          onClick={onEnroll}
          disabled={isEnrolling}
          className="h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
        >
          {isEnrolling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {enrollmentStatus === "PENDING"
            ? isId
              ? "Selesaikan Pembayaran"
              : "Complete Payment"
            : program.price > 0
              ? isId
                ? "Gabung Sekarang"
                : "Join Now"
              : isId
                ? "Gabung Program"
                : "Join Program"}
        </button>
      );
    }
    if (badge === "Coming Soon") {
      return (
        <a
          href={buildConciergeWhatsAppUrl(
            `Hello Concierge, I would like to join the waitlist for: ${program.title}`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          {isId ? "Daftar Waitlist" : "Join Waitlist"}
        </a>
      );
    }
    return (
      <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {isId ? "Ditutup" : "Closed"}
      </span>
    );
  };

  const [scrolledDown, setScrolledDown] = useState(false);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const next = e.currentTarget.scrollTop > 10;
    setScrolledDown((prev) => (prev === next ? prev : next));
  };

  const view = (
    <SwipeableDetailPage
      onClose={onClose}
      onScroll={handleScroll}
      className="profile-detail-scope fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {() => (
        <div className="min-h-full flex flex-col">
          {/* Top backdrop under global FloatingHeader (z-90) so header stays readable over hero */}
          <div
            aria-hidden="true"
            style={{ height: "calc(4.5rem + env(safe-area-inset-top))" }}
            className={`fixed top-0 inset-x-0 z-[65] pointer-events-none transition-colors duration-200 ${
              scrolledDown
                ? "bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md"
                : "bg-gradient-to-b from-[#FAFAFA]/95 via-[#FAFAFA]/75 to-transparent dark:from-[#08090b]/95 dark:via-[#08090b]/75"
            }`}
          />

          {/* FULL-SCREEN / FULL-BLEED HERO BANNER WITH OVERLAID LABELS & TITLE */}
          <section className="relative w-full h-[54vh] min-h-[360px] max-h-[520px] shrink-0 overflow-hidden bg-zinc-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={program.coverImage || "/programs/pilates.webp"}
              alt={program.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20" />

            <div className="absolute inset-x-0 bottom-0 max-w-2xl mx-auto px-5 sm:px-8 pb-6 sm:pb-8 space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-block px-2.5 py-0.5 bg-white text-zinc-950 text-[10px] font-mono font-semibold uppercase tracking-wider">
                  {formatLabel(program.locationType)}
                </span>
                <span className="inline-block px-2.5 py-0.5 bg-black/60 backdrop-blur-md text-white border border-white/20 text-[10px] font-mono font-semibold uppercase tracking-wider">
                  {enrolled ? (isId ? "Terdaftar" : "Enrolled") : badge}
                </span>
                {program.category && (
                  <span className="inline-block px-2.5 py-0.5 bg-black/60 backdrop-blur-md text-white border border-white/20 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    {program.category}
                  </span>
                )}
              </div>

              <h1 className="page-title text-white">
                {program.title}
              </h1>

              <p className="text-xs sm:text-sm text-white/80">
                Coach {program.coachName} ·{" "}
                {isOnline
                  ? `${totalDays} ${isId ? "modul" : "modules"}`
                  : `${totalDays} ${isId ? "hari" : "days"}`}
              </p>
            </div>
          </section>

          {/* DAY SCHEDULE PREVIEW (5 DAYS + FADE, MEETUP DAYS FOR HYBRID) */}
          <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 py-6 flex-1">
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="section-title text-zinc-950 dark:text-white">
                  {isOnline
                    ? isId
                      ? "Rencana Harian"
                      : "Daily Roadmap"
                    : isId
                      ? "Jadwal Meetup"
                      : "Meetup Schedule"}
                </h2>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {relevantDays.length} {isId ? "hari" : "days"}
                </span>
              </div>

              {previewDays.length === 0 ? (
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 py-2">
                  {isOnline
                    ? isId
                      ? "Detail aktivitas harian akan segera tersedia."
                      : "Daily activity details will be available soon."
                    : isId
                      ? "Jadwal meetup tatap muka akan diumumkan setelah pendaftaran."
                      : "Meetup schedule details will be announced upon enrollment."}
                </p>
              ) : (
                <div className="relative">
                  <ol className="divide-y divide-zinc-200/70 dark:divide-white/10">
                    {previewDays.map((d, idx) => {
                      const venue =
                        d.onsiteVenue || (!isOnline ? program.venueAddress || program.city : null);
                      const isFadeTeaser = hasMoreDays && idx === 5;
                      return (
                        <li
                          key={d.dayNumber}
                          className={`py-3.5 first:pt-1 space-y-1.5 ${
                            isFadeTeaser ? "opacity-35 select-none pointer-events-none" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              {isId ? `Hari ${d.dayNumber}` : `Day ${d.dayNumber}`}
                            </span>
                            <span className="px-2 py-0.5 bg-zinc-200/70 dark:bg-white/10 text-[10px] font-mono uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                              {dayLabel(d.dayType, isId)}
                            </span>
                          </div>

                          <p className="card-title text-zinc-950 dark:text-white">
                            {d.eventTitle || d.title}
                          </p>

                          {(d.eventDetails || d.onsiteSchedule || venue) && (
                            <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                              {d.eventDetails && <p>{d.eventDetails}</p>}
                              {d.onsiteSchedule && <p className="font-mono">{d.onsiteSchedule}</p>}
                              {venue && (
                                <p className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>{venue}</span>
                                </p>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>

                  {hasMoreDays && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#FAFAFA] via-[#FAFAFA]/85 to-transparent dark:from-[#08090b] dark:via-[#08090b]/85 flex items-end justify-center pb-1">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        +{relevantDays.length - 5}{" "}
                        {isId
                          ? "hari lainnya"
                          : relevantDays.length - 5 === 1
                            ? "more day"
                            : "more days"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* STICKY FOOTER: PRICE & BUY NOW */}
          <footer
            style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}
            className="sticky bottom-0 z-[70] mt-auto w-full bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-white/10 px-5 sm:px-8 pt-3"
          >
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  {enrolled
                    ? isId
                      ? "Akses Aktif"
                      : "Active Access"
                    : `${seatsLeft} ${isId ? "slot tersisa" : "slots left"}`}
                </p>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-lg sm:text-xl font-geometric font-semibold text-zinc-950 dark:text-white tabular-nums whitespace-nowrap">
                    {program.price > 0
                      ? formatIdr(program.price)
                      : isId
                        ? "Gratis"
                        : "Free"}
                  </span>
                  {discountPct > 0 && !enrolled && (
                    <span className="text-xs font-mono text-zinc-400 line-through tabular-nums whitespace-nowrap">
                      {formatIdr(actualPrice)}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">{renderPrimaryAction()}</div>
            </div>
          </footer>
        </div>
      )}
    </SwipeableDetailPage>
  );

  return view;
}
