"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import {
  Calendar,
  ChevronDown,
  Clock,
  ExternalLink,
  Flame,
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
  if (normalized === "HYBRID") return "Hybrid";
  return isId ? "Online" : "Online";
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
    <div className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-white/[0.02] transition cursor-pointer"
      >
        <span className="font-geometric font-semibold text-left truncate">
          {title}
          {typeof count === "number" ? ` (${count})` : ""}
        </span>
        <span className="inline-flex items-center gap-1.5 shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{open ? hideLabel : showLabel}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {open && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-zinc-200/70 dark:border-white/10">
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

  const renderPrimaryAction = (fullWidth = false) => {
    const widthCls = fullWidth ? "w-full justify-center" : "";
    if (enrolled) {
      return (
        <button
          type="button"
          onClick={onOpenPlan}
          className={`${widthCls} h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center active:scale-[0.98] transition cursor-pointer`}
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
          className={`${widthCls} h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center active:scale-[0.98] transition cursor-pointer`}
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
          className={`${widthCls} h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 active:scale-[0.98] transition`}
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

  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [scrolledDown, setScrolledDown] = useState(false);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const next = e.currentTarget.scrollTop > 10;
    setScrolledDown((prev) => (prev === next ? prev : next));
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
      style={{ paddingTop: "calc(4.75rem + env(safe-area-inset-top))" }}
      className="fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {({ close }) => (
        <>
          {/* Frosted backdrop under global FloatingHeader (z-90) when scrolled */}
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

            {/* HERO IMAGE (PURE, ZERO OVERLAY TEXT) */}
            <div className="w-full h-56 sm:h-72 overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200/70 dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={program.coverImage || "/programs/pilates.webp"}
                alt={program.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* EDITORIAL HEADER + INLINE PRICING & ENROLL CARD */}
            <section className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block px-2.5 py-0.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    {formatLabel(program.locationType, isId)}
                  </span>
                  <span className="inline-block px-2.5 py-0.5 bg-zinc-200/80 dark:bg-white/10 text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    {enrolled ? (isId ? "Terdaftar" : "Enrolled") : badge}
                  </span>
                  {program.batchNumber ? (
                    <span className="inline-block px-2.5 py-0.5 bg-zinc-200/80 dark:bg-white/10 text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                      Batch {program.batchNumber}
                    </span>
                  ) : null}
                  {program.organizationName && (
                    <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 bg-zinc-200/80 dark:bg-white/10 text-[10px] font-mono uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                      {program.organizationLogo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={program.organizationLogo}
                          alt={program.organizationName}
                          className="w-3.5 h-3.5 object-contain bg-white shrink-0"
                        />
                      )}
                      <span>{program.organizationName}</span>
                    </span>
                  )}
                </div>

                <h1 className="page-title text-zinc-950 dark:text-white">
                  {program.title}
                </h1>

                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Coach {program.coachName}
                  {program.category ? ` · ${program.category}` : ""} ·{" "}
                  {isOnline
                    ? `${totalDays} ${isId ? "modul" : "modules"}`
                    : `${totalDays} ${isId ? "hari" : "days"}`}
                </p>
              </div>

              {/* INLINE ENROLLMENT CARD (SCROLLS NATURALLY WITH PAGE) */}
              <div className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-4">
                <div className="flex items-end justify-between gap-4 flex-wrap">
                  <div className="space-y-1">
                    <span className="eyebrow-label text-zinc-500 dark:text-zinc-400 block">
                      {enrolled
                        ? isId
                          ? "Status Keanggotaan"
                          : "Membership Status"
                        : isId
                          ? "Biaya Program"
                          : "Program Tuition"}
                    </span>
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
                  </div>

                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {enrolled
                      ? isId
                        ? "Akses Aktif"
                        : "Active Access"
                      : `${seatsLeft} ${isId ? "slot tersisa" : "slots left"}`}
                  </span>
                </div>

                {renderPrimaryAction(true)}
              </div>
            </section>

            {/* QUICK SPECS GRID */}
            <section
              aria-label={isId ? "Ringkasan Spesifikasi" : "Quick Specifications"}
              className="grid grid-cols-2 gap-px bg-zinc-200/80 dark:bg-white/10 border border-zinc-200/80 dark:border-white/10"
            >
              <div className="bg-white dark:bg-[#0f1014] p-3.5 sm:p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 eyebrow-label text-zinc-500 dark:text-zinc-400">
                  <Flame className="w-3 h-3" />
                  <span>{isId ? "Intensitas" : "Intensity"}</span>
                </span>
                <p className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white">
                  {difficultyLabel(program.difficultyLevel, isId)}
                </p>
              </div>

              <div className="bg-white dark:bg-[#0f1014] p-3.5 sm:p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 eyebrow-label text-zinc-500 dark:text-zinc-400">
                  <Clock className="w-3 h-3" />
                  <span>{isId ? "Komitmen" : "Commitment"}</span>
                </span>
                <p className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white">
                  {program.dailyCommitment || (isId ? "20–30 mnt/hari" : "20–30 mins/day")}
                </p>
              </div>

              <div className="bg-white dark:bg-[#0f1014] p-3.5 sm:p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 eyebrow-label text-zinc-500 dark:text-zinc-400">
                  <Calendar className="w-3 h-3" />
                  <span>{isId ? "Struktur" : "Structure"}</span>
                </span>
                <p className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white">
                  {trainingDaysCount} {isId ? "Latihan" : "Train"} ·{" "}
                  {!isOnline ? `${connectDaysCount} ${isId ? "Sesi" : "Connect"} · ` : ""}
                  {restDaysCount} {isId ? "Istirahat" : "Rest"}
                </p>
              </div>

              <div className="bg-white dark:bg-[#0f1014] p-3.5 sm:p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 eyebrow-label text-zinc-500 dark:text-zinc-400">
                  <MapPin className="w-3 h-3" />
                  <span>{isId ? "Lokasi" : "Location"}</span>
                </span>
                <p className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white truncate">
                  {isOnline
                    ? isId
                      ? "Global · Kapan Saja"
                      : "Global · Anytime"
                    : program.city || "Jakarta"}
                </p>
              </div>
            </section>

            {/* OVERVIEW, VIDEO & LEAD COACH */}
            <section className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-5">
              <div className="space-y-2.5">
                <span className="eyebrow-label text-zinc-500 dark:text-zinc-400 block">
                  {isId ? "Ringkasan Program" : "Program Overview"}
                </span>
                <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                  {program.description}
                </p>
              </div>

              <ProgramIntroVideoPlayer
                videoUrl={program.introVideoUrl}
                fallbackImage={program.coverImage}
                coachName={program.coachName}
                programTitle={program.title}
              />

              {/* Lead Coach */}
              <div className="pt-4 border-t border-zinc-200/70 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coachAvatarSrc}
                    alt={program.coachName}
                    className="w-11 h-11 rounded-full object-cover object-top shrink-0 bg-zinc-200 dark:bg-zinc-800"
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

              {/* Registration & Schedule Dates */}
              <dl className="pt-2 border-t border-zinc-200/70 dark:border-white/10 divide-y divide-zinc-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {!isOnline && program.venueAddress && (
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                    <dt className="eyebrow-label text-zinc-500 dark:text-zinc-400 shrink-0">
                      {isId ? "Tempat" : "Venue"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                      {program.venueAddress}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                  <dt className="eyebrow-label text-zinc-500 dark:text-zinc-400 shrink-0">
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
                <div className="pt-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                  <dt className="eyebrow-label text-zinc-500 dark:text-zinc-400 shrink-0">
                    {isId ? "Jadwal Program" : "Program Dates"}
                  </dt>
                  <dd className="font-medium text-zinc-950 dark:text-white sm:text-right break-words">
                    {isOnline || !program.startDate
                      ? `${isId ? "Fleksibel" : "Flexible"} (${totalDays} ${isId ? "modul" : "modules"})`
                      : `${formatDateWib(program.startDate)} – ${formatDateWib(program.endDate)} (${totalDays} ${isId ? "hari" : "days"})`}
                  </dd>
                </div>
              </dl>
            </section>

            {/* MEETUPS & LIVE SESSIONS (Hybrid Only) */}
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
                  <div className="divide-y divide-zinc-200/70 dark:divide-white/10">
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

            {/* TERMS & COMMUNITY */}
            <ProgramAccordion
              title={isId ? "Syarat & Ketentuan" : "Terms & Conditions"}
              open={termsOpen}
              onToggle={() => setTermsOpen((p) => !p)}
              showLabel={showLabel}
              hideLabel={hideLabel}
            >
              <div className="space-y-4 text-xs sm:text-sm">
                <div className="pb-3 border-b border-zinc-200/70 dark:border-white/10 flex items-center justify-between gap-3">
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
                    <div className="divide-y divide-zinc-200/70 dark:divide-white/10">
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
        </>
      )}
    </SwipeableDetailPage>
  );

  return typeof document !== "undefined" ? createPortal(view, document.body) : null;
}
