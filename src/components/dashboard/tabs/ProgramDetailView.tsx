"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { ExternalLink, MapPin } from "lucide-react";
import { resolvePublicBadge } from "@/wellness/utils/timeline";
import { buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { ProgramTermChapter } from "@/wellness/utils/json";
import { HeaderBackButton, formatIdr, safeHttpUrl } from "./shared";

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
  return isId ? "Pertemuan" : "Connect";
}

export function ProgramDetailView({
  program,
  enrollmentStatus,
  hideHeaderAction,
  onClose,
  onOpenPlan,
  onEnroll,
}: {
  program: DetailProgram;
  enrollmentStatus: "ACTIVE" | "PENDING" | null;
  hideHeaderAction?: boolean;
  onClose: () => void;
  onOpenPlan: () => void;
  onEnroll: () => void;
}) {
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
  const community = safeHttpUrl(program.communityLink);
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

  const orderedDays = useMemo(
    () => [...program.days].sort((a, b) => a.dayNumber - b.dayNumber),
    [program.days]
  );

  const renderPrimaryAction = () => {
    if (enrolled) {
      return (
        <button
          type="button"
          onClick={onOpenPlan}
          className="w-full justify-center h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center active:scale-[0.98] transition cursor-pointer"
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
          className="w-full justify-center h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center active:scale-[0.98] transition cursor-pointer"
        >
          {enrollmentStatus === "PENDING"
            ? isId
              ? "Selesaikan Pembayaran"
              : "Complete Payment"
            : program.price > 0
              ? isId
                ? "Daftar Sekarang"
                : "Enroll Now"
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
          className="w-full justify-center h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 active:scale-[0.98] transition"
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

  const conciergeUrl = community
    ? community
    : buildConciergeWhatsAppUrl(`Hello Concierge, I have a question about program: ${program.title}`);

  const view = (
    <SwipeableDetailPage
      onClose={onClose}
      onScroll={handleScroll}
      style={{ paddingTop: "calc(4.75rem + env(safe-area-inset-top))" }}
      className="fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {({ close }) => (
        <>
          <div
            aria-hidden="true"
            style={{ height: "calc(4.25rem + env(safe-area-inset-top))" }}
            className={`fixed top-0 inset-x-0 z-[65] pointer-events-none transition-colors duration-200 ${
              scrolledDown
                ? "bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md"
                : "bg-transparent"
            }`}
          />

          <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 pt-1 pb-16 flex-1 space-y-6">
            {/* TOP NAVIGATION ROW */}
            <div className="flex items-center justify-between gap-3">
              <HeaderBackButton onClick={close} />

              {!hideHeaderAction && (
                <a
                  href={conciergeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white active:scale-95 transition inline-flex items-center gap-1"
                >
                  <span>{community ? (isId ? "Komunitas" : "Community") : "Concierge"}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* HERO IMAGE */}
            <div className="w-full h-52 sm:h-64 overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200/70 dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={program.coverImage || "/programs/pilates.webp"}
                alt={program.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* HEADER + INLINE PRICE & ENROLL */}
            <section className="space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block px-2.5 py-0.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    {formatLabel(program.locationType)}
                  </span>
                  <span className="inline-block px-2.5 py-0.5 bg-zinc-200/80 dark:bg-white/10 text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    {enrolled ? (isId ? "Terdaftar" : "Enrolled") : badge}
                  </span>
                </div>

                <h1 className="page-title text-zinc-950 dark:text-white">
                  {program.title}
                </h1>

                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  Coach {program.coachName} ·{" "}
                  {isOnline
                    ? `${totalDays} ${isId ? "modul" : "modules"}`
                    : `${totalDays} ${isId ? "hari" : "days"}`}
                </p>
              </div>

              <div className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-4">
                <div className="flex items-end justify-between gap-4 flex-wrap">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-2xl sm:text-[28px] font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white tabular-nums">
                      {program.price > 0
                        ? formatIdr(program.price)
                        : isId
                          ? "Gratis"
                          : "Free"}
                    </span>
                    {discountPct > 0 && !enrolled && (
                      <>
                        <span className="text-xs font-mono text-zinc-400 line-through tabular-nums">
                          {formatIdr(actualPrice)}
                        </span>
                        <span className="px-1.5 py-0.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[10px] font-mono font-semibold">
                          -{discountPct}%
                        </span>
                      </>
                    )}
                  </div>

                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {enrolled
                      ? isId
                        ? "Akses Aktif"
                        : "Active Access"
                      : `${seatsLeft} ${isId ? "slot tersisa" : "slots left"}`}
                  </span>
                </div>

                {renderPrimaryAction()}
              </div>
            </section>

            {/* DAY 1 TO FINAL DAY SCHEDULE */}
            <section className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="section-title text-zinc-950 dark:text-white">
                  {isId ? "Rencana Harian" : "Daily Roadmap"}
                </h2>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {isId ? `Hari 1 – ${orderedDays.length || totalDays}` : `Day 1 – ${orderedDays.length || totalDays}`}
                </span>
              </div>

              {orderedDays.length === 0 ? (
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 py-2">
                  {isId
                    ? "Detail aktivitas harian akan segera tersedia."
                    : "Daily activity details will be available soon."}
                </p>
              ) : (
                <ol className="divide-y divide-zinc-200/70 dark:divide-white/10">
                  {orderedDays.map((d) => {
                    const venue = d.onsiteVenue || (!isOnline ? program.venueAddress || program.city : null);
                    return (
                      <li key={d.dayNumber} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {isId ? `Hari ${d.dayNumber}` : `Day ${d.dayNumber}`}
                          </span>
                          <span className="px-2 py-0.5 bg-zinc-100 dark:bg-white/10 text-[10px] font-mono uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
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
              )}
            </section>
          </div>
        </>
      )}
    </SwipeableDetailPage>
  );

  return typeof document !== "undefined" ? createPortal(view, document.body) : null;
}
