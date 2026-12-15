"use client";

import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import {
  ChevronDown,
  ExternalLink,
  Lock,
  MapPin,
  Users,
  Video,
} from "lucide-react";
import { resolvePublicBadge } from "@/wellness/utils/timeline";
import { buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import type { ProgramTermChapter } from "@/wellness/utils/json";
import { HeaderBackButton, formatDateWib, formatIdr, safeHttpUrl } from "./shared";
import { ProgramIntroVideoPlayer } from "./ProgramIntroVideoPlayer";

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

function difficultyLabel(level: string | undefined, isId: boolean) {
  const value = (level || "").toUpperCase();
  if (value.includes("HIGH") || value === "HIGH_INTENSITY") {
    return isId ? "Intensitas Tinggi" : "High Intensity";
  }
  if (value === "ADVANCED") return isId ? "Lanjutan" : "Advanced";
  if (value === "INTERMEDIATE") return isId ? "Menengah" : "Intermediate";
  if (value === "MODERATE") return isId ? "Sedang" : "Moderate";
  if (value === "BEGINNER") return isId ? "Pemula" : "Beginner";
  return level || (isId ? "Semua Level" : "All Levels");
}

function formatLabel(type: string | undefined, isId: boolean) {
  const normalized = (type || "ONLINE").toUpperCase();
  if (normalized === "HYBRID") return isId ? "Hybrid (Onsite + Online)" : "Hybrid (Onsite + Online)";
  if (normalized === "ONSITE") return isId ? "Onsite (Tatap Muka)" : "Onsite (In-Person)";
  return isId ? "Online (Fleksibel)" : "Online (Anytime)";
}

function dayLabel(type: string, isId: boolean) {
  if (type === "REST_DAY") return isId ? "Istirahat" : "Rest";
  if (type === "TRAINING_DAY") return isId ? "Latihan" : "Training";
  return isId ? "Pertemuan" : "Connect";
}

function ProgramAccordion({
  title,
  count,
  open,
  onToggle,
  showLabel,
  hideLabel,
  children,
}: {
  title: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 hover:opacity-85 transition cursor-pointer"
      >
        <span className="font-geometric font-semibold text-left truncate">
          {title}
          {typeof count === "number" ? ` (${count})` : ""}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{open ? hideLabel : showLabel}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {open && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-zinc-200/60 dark:border-white/10">
          {children}
        </div>
      )}
    </div>
  );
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
  const trainingDaysCount = program.days.filter((d) => d.dayType === "TRAINING_DAY").length;
  const restDaysCount = program.days.filter((d) => d.dayType === "REST_DAY").length;
  const connectDaysCount = program.days.filter(
    (d) => d.dayType !== "TRAINING_DAY" && d.dayType !== "REST_DAY"
  ).length;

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

  const liveSessions = program.days.filter(
    (d) =>
      d.dayType === "MEETUP_DAY" ||
      d.dayType === "CONNECTION_DAY" ||
      Boolean(d.onsiteVenue) ||
      Boolean(d.onsiteSchedule) ||
      Boolean(d.meetupLink) ||
      Boolean(d.eventTitle)
  );

  const baseTime = program.startDate ? new Date(program.startDate).getTime() : NaN;

  let action: React.ReactNode = null;
  if (enrolled) {
    action = (
      <button
        type="button"
        onClick={onOpenPlan}
        className="px-5 py-2.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider active:scale-95 transition cursor-pointer"
      >
        {isId ? "Buka Program" : "Open Program"}
      </button>
    );
  } else if (enrollmentStatus === "PENDING" || badge === "Open Registration") {
    action = (
      <button
        type="button"
        onClick={onEnroll}
        className="px-5 py-2.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider active:scale-95 transition cursor-pointer"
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
  } else if (badge === "Coming Soon") {
    action = (
      <a
        href={buildConciergeWhatsAppUrl(
          `Hello Concierge, I would like to join the waitlist for: ${program.title}`
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="px-5 py-2.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 active:scale-95 transition"
      >
        {isId ? "Daftar Waitlist" : "Join Waitlist"}
      </a>
    );
  } else {
    action = (
      <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {isId ? "Ditutup" : "Closed"}
      </span>
    );
  }

  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const lastScrollYRef = useRef(0);
  const [headerVisible, setHeaderVisible] = useState(true);
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop;
    const delta = y - lastScrollYRef.current;
    if (y < 40) {
      setHeaderVisible(true);
    } else if (delta > 6) {
      setHeaderVisible(false);
    } else if (delta < -6) {
      setHeaderVisible(true);
    }
    lastScrollYRef.current = y;
  };

  const conciergeUrl = community
    ? community
    : buildConciergeWhatsAppUrl(`Hello Concierge, I have a question about program: ${program.title}`);

  const coachAvatarSrc =
    program.coachName.toLowerCase().includes("marcus") ||
    program.coachName.toLowerCase().includes("vance")
      ? "/coach2.webp"
      : program.coachName.toLowerCase().includes("elena")
        ? "/coach3.webp"
        : "/coach.webp";

  const showLabel = isId ? "Tampilkan" : "Show";
  const hideLabel = isId ? "Sembunyikan" : "Hide";

  const view = (
    <SwipeableDetailPage
      onClose={onClose}
      onScroll={handleScroll}
      style={{ paddingTop: "calc(3.75rem + env(safe-area-inset-top))" }}
      className="fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {({ close }) => (
        <>
          {/* HERO COVER */}
          <div className="relative h-[320px] sm:h-[380px] w-full overflow-hidden bg-black shrink-0">
            <div
              className={`absolute top-3 inset-x-0 z-20 max-w-5xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 transition-opacity duration-200 ${
                headerVisible ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              <HeaderBackButton
                onClick={close}
                overlay
                className="pointer-events-auto bg-black/50 backdrop-blur-md px-3 py-1.5"
              />

              {!hideHeaderAction && (
                <a
                  href={conciergeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto bg-black/50 backdrop-blur-md px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:text-white/85 active:scale-95 transition inline-flex items-center justify-center"
                >
                  <span>{community ? (isId ? "Komunitas" : "Community") : "Concierge"}</span>
                </a>
              )}
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={program.coverImage || "/programs/pilates.webp"}
              alt={program.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 z-[1] bg-gradient-to-t from-black/90 via-black/55 to-black/45 pointer-events-none" />

            <div className="absolute inset-x-0 bottom-8 sm:bottom-10 z-10">
              <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block px-2.5 py-0.5 bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-medium tracking-[0.03em] text-white">
                    {enrolled ? (isId ? "Terdaftar" : "Enrolled") : badge}
                  </span>
                  {program.batchNumber ? (
                    <span className="inline-block px-2.5 py-0.5 bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-mono font-semibold uppercase tracking-wider text-white">
                      Batch {program.batchNumber}
                    </span>
                  ) : null}
                  {program.organizationName && (
                    <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 bg-black/50 backdrop-blur-md border border-white/20 text-[10px] font-mono uppercase tracking-wider text-white/95">
                      {program.organizationLogo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={program.organizationLogo}
                          alt={program.organizationName}
                          className="w-4 h-4 object-contain bg-white shrink-0"
                        />
                      )}
                      <span>{program.organizationName}</span>
                    </span>
                  )}
                </div>

                <h1 className="page-title text-white drop-shadow-md">
                  {program.title}
                </h1>

                <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-lg">
                  {program.organizationName ? `${program.organizationName} · ` : ""}
                  Coach {program.coachName} ·{" "}
                  {isOnline
                    ? `${totalDays} ${isId ? "modul" : "modules"}`
                    : `${totalDays} ${isId ? "hari" : "days"}`}{" "}
                  · {program.dailyCommitment || (isId ? "20–30 mnt/hari" : "20–30 mins/day")}
                </p>
              </div>
            </div>
          </div>

          {/* CLEAN CONTENT CONTAINER */}
          <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 pt-6 pb-36 flex-1 space-y-5">
            {/* 1. OVERVIEW (OPEN BY DEFAULT: DESCRIPTION + COACH + TIMELINE) */}
            <section className="space-y-4">
              <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 p-4 sm:p-5 space-y-4">
                <span className="eyebrow-label text-[var(--ink-muted)] block">
                  {isId ? "Ringkasan Program" : "Program Overview"}
                </span>

                <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                  {program.description}
                </p>

                <ProgramIntroVideoPlayer
                  videoUrl={program.introVideoUrl}
                  fallbackImage={program.coverImage}
                  coachName={program.coachName}
                  programTitle={program.title}
                />

                {/* Lead Coach */}
                <div className="pt-4 border-t border-zinc-200/60 dark:border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coachAvatarSrc}
                      alt={program.coachName}
                      className="w-12 h-12 object-cover object-top shrink-0 bg-zinc-200 dark:bg-zinc-800"
                    />
                    <div className="min-w-0">
                      <p className="card-title text-zinc-950 dark:text-white truncate">
                        Coach {program.coachName}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {program.coachTitle || (isId ? "Pelatih Utama" : "Lead Coach")}
                      </p>
                    </div>
                  </div>
                  <a
                    href={buildConciergeWhatsAppUrl(
                      `Hello Concierge, I have a question for Coach ${program.coachName} regarding program: ${program.title}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs font-medium text-zinc-950 dark:text-white hover:underline inline-flex items-center gap-1"
                  >
                    <span>{isId ? "Tanya Coach" : "Ask Coach"}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Key Info & Timeline */}
                <dl className="pt-3 border-t border-zinc-200/60 dark:border-white/10 divide-y divide-zinc-200/60 dark:divide-white/10 text-xs sm:text-sm">
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Format" : "Format"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {formatLabel(program.locationType, isId)}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Intensitas" : "Intensity"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {difficultyLabel(program.difficultyLevel, isId)}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Komitmen" : "Commitment"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {program.dailyCommitment || (isId ? "20–30 mnt/hari" : "20–30 mins/day")}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Lokasi" : "Location"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {isOnline
                        ? isId
                          ? "Akses Global · Kapan Saja"
                          : "Global · Anytime Access"
                        : program.city || "Jakarta"}
                    </dd>
                  </div>
                  {!isOnline && program.venueAddress && (
                    <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                      <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                        {isId ? "Tempat" : "Venue"}
                      </dt>
                      <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                        {program.venueAddress}
                      </dd>
                    </div>
                  )}
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Pendaftaran" : "Registration"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {isOnline
                        ? isId
                          ? "Selalu Buka"
                          : "Always Open"
                        : `${
                            program.registrationOpenDate
                              ? formatDateWib(program.registrationOpenDate)
                              : isId
                                ? "Buka"
                                : "Open"
                          } – ${formatDateWib(program.registrationDeadline)}`}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-[var(--ink-muted)] shrink-0">
                      {isId ? "Jadwal Program" : "Program Dates"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {isOnline || !program.startDate
                        ? `${isId ? "Fleksibel" : "Flexible"} (${totalDays} ${isId ? "modul" : "modules"})`
                        : `${formatDateWib(program.startDate)} – ${formatDateWib(program.endDate)} (${totalDays} ${isId ? "hari" : "days"})`}
                    </dd>
                  </div>
                </dl>

                {/* Day Breakdown */}
                <div
                  className={`pt-4 border-t border-zinc-200/60 dark:border-white/10 grid ${
                    isOnline ? "grid-cols-2" : "grid-cols-3"
                  } divide-x divide-zinc-200/60 dark:divide-white/10 text-center`}
                >
                  <div>
                    <span className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white block">
                      {trainingDaysCount}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isId ? "Latihan" : "Training"}
                    </span>
                  </div>
                  {!isOnline && (
                    <div>
                      <span className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white block">
                        {connectDaysCount}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {isId ? "Pertemuan" : "Connect"}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white block">
                      {restDaysCount}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isId ? "Istirahat" : "Rest"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. MEETUPS & LIVE SESSIONS (Hybrid / Onsite Only) */}
            {!isOnline && (
              <ProgramAccordion
                title={isId ? "Sesi Langsung & Pertemuan" : "Meetups & Live Sessions"}
                count={liveSessions.length}
                open={sessionsOpen}
                onToggle={() => setSessionsOpen((p) => !p)}
                showLabel={showLabel}
                hideLabel={hideLabel}
              >
                {liveSessions.length === 0 ? (
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed py-2">
                    {isId
                      ? "Jadwal pertemuan tatap muka akan diumumkan di grup komunitas setelah pendaftaran."
                      : "Live session dates will be announced inside your cohort community."}
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-200/60 dark:divide-white/10">
                    {liveSessions.map((d) => {
                      const sessionDate = !Number.isNaN(baseTime)
                        ? formatDateWib(new Date(baseTime + (d.dayNumber - 1) * 86400000))
                        : null;
                      const venue = d.onsiteVenue || program.venueAddress || program.city || "Jakarta";
                      const meetUrl = safeHttpUrl(d.meetupLink);
                      const mapUrl = safeHttpUrl(d.mapLink);
                      return (
                        <div key={d.dayNumber} className="py-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                            <span>
                              {isId ? `Hari ${d.dayNumber}` : `Day ${d.dayNumber}`} ·{" "}
                              {dayLabel(d.dayType, isId)}
                            </span>
                            {sessionDate && <span>{sessionDate}</span>}
                          </div>
                          <h3 className="card-title text-zinc-950 dark:text-white">
                            {d.eventTitle || d.title}
                          </h3>
                          {d.onsiteSchedule && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-300">
                              {d.onsiteSchedule}
                            </p>
                          )}
                          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                            {mapUrl ? (
                              <a
                                href={mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white underline underline-offset-4"
                              >
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                <span>{venue}</span>
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                <span>{venue}</span>
                              </span>
                            )}
                            {meetUrl && (
                              <span className="inline-flex items-center gap-1">
                                <Video className="w-3.5 h-3.5 shrink-0" />
                                <span>{isId ? "Tautan sesi tersedia" : "Live stream link"}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ProgramAccordion>
            )}

            {/* 3. TERMS & COMMUNITY */}
            <ProgramAccordion
              title={isId ? "Syarat & Ketentuan" : "Terms & Conditions"}
              open={termsOpen}
              onToggle={() => setTermsOpen((p) => !p)}
              showLabel={showLabel}
              hideLabel={hideLabel}
            >
              <div className="space-y-4 text-xs sm:text-sm">
                <div className="pb-3 border-b border-zinc-200/60 dark:border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-medium text-zinc-950 dark:text-white block">
                        {isId ? "Komunitas Program" : "Cohort Community"}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 block truncate">
                        {enrolled && community
                          ? isId
                            ? "Akses langsung ke grup coach"
                            : "Direct access to coach chat"
                          : isId
                            ? "Terbuka setelah mendaftar"
                            : "Unlocked upon enrollment"}
                      </span>
                    </div>
                  </div>
                  {enrolled && community ? (
                    <a
                      href={community}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-zinc-950 dark:text-white underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>{isId ? "Gabung" : "Join"}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-zinc-400 inline-flex items-center gap-1 shrink-0">
                      <Lock className="w-3 h-3" />
                      <span>{isId ? "Member" : "Members"}</span>
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {program.termsChapters && program.termsChapters.length > 0 ? (
                    <div className="divide-y divide-zinc-200/60 dark:divide-white/10">
                      {program.termsChapters.map((ch, idx) => (
                        <div key={idx} className="py-3 space-y-1.5">
                          <p className="font-medium text-zinc-950 dark:text-white">{ch.chapter}</p>
                          <ul className="space-y-1 pl-4 list-disc">
                            {ch.clauses.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : program.termsList && program.termsList.length > 0 ? (
                    <ul className="space-y-1.5 pl-4 list-disc">
                      {program.termsList.map((term, idx) => (
                        <li key={idx}>{term}</li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="space-y-1.5 pl-4 list-disc text-zinc-500 dark:text-zinc-400">
                      <li>
                        {isId
                          ? "Catatan tugas harian direset otomatis pukul 00:00 WIB (UTC+7)."
                          : "Daily task logs reset automatically at 00:00 WIB (UTC+7)."}
                      </li>
                      <li>
                        {isId
                          ? "Konsultasikan dengan dokter sebelum memulai latihan intensitas tinggi."
                          : "Consult a physician prior to commencing high-intensity physical routines."}
                      </li>
                      <li>
                        {isId
                          ? "Pendaftaran program tidak dapat dipindahtangankan setelah tanggal mulai."
                          : "Cohort registrations are non-transferable once the start date commences."}
                      </li>
                    </ul>
                  )}
                </div>
              </div>
            </ProgramAccordion>
          </div>

          {/* FLOATING STICKY BOTTOM DOCK */}
          <div className="fixed bottom-3 sm:bottom-4 inset-x-0 z-[61] px-5 sm:px-8 pointer-events-none">
            <div className="max-w-2xl mx-auto border border-zinc-200/80 dark:border-white/15 bg-white/95 dark:bg-[#121215]/95 backdrop-blur-2xl shadow-xl px-4 py-3 sm:px-5 flex items-center justify-between gap-3 pointer-events-auto">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  {enrolled ? (isId ? "Member Aktif" : "Active Member") : badge} · {seatsLeft}{" "}
                  {isId ? "slot tersisa" : "slots left"}
                </p>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <p className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white whitespace-nowrap">
                    {program.price > 0 ? formatIdr(program.price) : isId ? "Gratis" : "Free"}
                  </p>
                  {discountPct > 0 && !enrolled && (
                    <span className="text-xs text-zinc-400 line-through whitespace-nowrap">
                      {formatIdr(actualPrice)}
                    </span>
                  )}
                </div>
              </div>
              <div className="shrink-0 whitespace-nowrap">{action}</div>
            </div>
          </div>
        </>
      )}
    </SwipeableDetailPage>
  );

  return typeof document !== "undefined" ? createPortal(view, document.body) : null;
}
