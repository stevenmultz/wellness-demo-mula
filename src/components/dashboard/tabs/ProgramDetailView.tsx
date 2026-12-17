"use client";

import { useEffect, useMemo, useState } from "react";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { Calendar, Clock, Loader2, MapPin, Play, QrCode, ShieldCheck, X } from "lucide-react";
import { resolvePublicBadge } from "@/wellness/utils/timeline";
import { buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { normalizeVideoEmbed } from "@/wellness/integrations/video-provider";
import type { ProgramTermChapter } from "@/wellness/utils/json";
import { HeaderBackButton, formatDateWib, formatIdr } from "./shared";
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

function formatLabel(type: string | undefined) {
  return (type || "ONLINE").toUpperCase() === "HYBRID" ? "Hybrid" : "Online";
}

function dayLabel(type: string, isId: boolean) {
  if (type === "REST_DAY") return isId ? "Istirahat" : "Rest";
  if (type === "TRAINING_DAY") return isId ? "Latihan" : "Training";
  return "Meetup";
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

  const [step, setStep] = useState<"detail" | "review" | "terms">("detail");
  const [videoOpen, setVideoOpen] = useState(false);
  const [agreeScheduleLocation, setAgreeScheduleLocation] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);

  useEffect(() => {
    setStep("detail");
    setVideoOpen(false);
    setAgreeScheduleLocation(false);
    setAgreeTerms(false);
    setReviewError(null);
    setTermsError(null);
  }, [program.id]);

  useEffect(() => {
    if (!videoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVideoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [videoOpen]);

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
  const hasIntroVideo = Boolean(normalizeVideoEmbed(program.introVideoUrl).embedUrl);

  const sortedDays = useMemo(
    () => [...program.days].sort((a, b) => a.dayNumber - b.dayNumber),
    [program.days]
  );

  type RoadmapEntry =
    | { type: "day"; day: DetailDay }
    | { type: "gap"; key: string; count: number };

  const roadmapEntries = useMemo<RoadmapEntry[]>(() => {
    if (sortedDays.length === 0) return [];

    if (isOnline) {
      if (sortedDays.length <= 4) {
        return sortedDays.map((day) => ({ type: "day", day }));
      }
      const head = sortedDays.slice(0, 3).map((day): RoadmapEntry => ({ type: "day", day }));
      const tail = sortedDays[sortedDays.length - 1];
      return [
        ...head,
        { type: "gap", key: "online-gap", count: sortedDays.length - 4 },
        { type: "day", day: tail },
      ];
    }

    const isMeetupDay = (d: DetailDay) =>
      d.dayType === "MEETUP_DAY" ||
      d.dayType === "CONNECTION_DAY" ||
      Boolean(d.onsiteVenue) ||
      Boolean(d.onsiteSchedule) ||
      Boolean(d.meetupLink) ||
      Boolean(d.eventTitle);

    const selectedIndices: number[] = [];
    sortedDays.forEach((d, idx) => {
      if (idx === 0 || idx === sortedDays.length - 1 || isMeetupDay(d)) {
        selectedIndices.push(idx);
      }
    });

    const entries: RoadmapEntry[] = [];
    for (let i = 0; i < selectedIndices.length; i++) {
      const currIdx = selectedIndices[i];
      if (i > 0) {
        const prevIdx = selectedIndices[i - 1];
        const gap = currIdx - prevIdx - 1;
        if (gap > 0) {
          entries.push({ type: "gap", key: `gap-${prevIdx}-${currIdx}`, count: gap });
        }
      }
      entries.push({ type: "day", day: sortedDays[currIdx] });
    }
    return entries;
  }, [sortedDays, isOnline]);

  const termsItems = useMemo(() => {
    if (program.termsChapters && program.termsChapters.length > 0) {
      return program.termsChapters.flatMap((ch) =>
        ch.clauses.map((c) => `${ch.chapter}: ${c}`)
      );
    }
    if (program.termsList && program.termsList.length > 0) {
      return program.termsList;
    }
    return isId
      ? [
          "Peserta menyatakan dalam kondisi fisik sehat dan siap mengikuti protokol latihan harian.",
          "Seluruh biaya program bersifat final, tidak dapat dikembalikan, dan tidak dapat dipindahtangankan setelah tanggal mulai.",
          "Seluruh materi video, panduan, dan grup komunitas hanya untuk penggunaan pribadi member terdaftar.",
          "Catatan tugas harian direset otomatis pukul 00:00 WIB (UTC+7).",
        ]
      : [
          "Participants confirm they are in good physical health and medically cleared to engage in daily protocols.",
          "All program tuition fees are final, non-refundable, and non-transferable once the start date commences.",
          "All video routines and community materials are strictly for personal use by enrolled members.",
          "Daily task logs reset automatically at 00:00 WIB (UTC+7).",
        ];
  }, [program.termsChapters, program.termsList, isId]);

  const scheduleSummary =
    isOnline || !program.startDate
      ? `${isId ? "Fleksibel · Kapan Saja" : "Flexible · Anytime"} (${totalDays} ${
          isId ? "modul" : "modules"
        })`
      : `${formatDateWib(program.startDate)} – ${formatDateWib(program.endDate)} (${totalDays} ${
          isId ? "hari" : "days"
        })`;

  const locationSummary = isOnline
    ? isId
      ? "Online · Akses Global"
      : "Online · Global Access"
    : [program.venueAddress, program.city].filter(Boolean).join(", ") || "Jakarta";

  const handleProceedToPayment = () => {
    if (!agreeScheduleLocation || !agreeTerms) {
      setReviewError(
        isId
          ? "Harap centang persetujuan waktu/tempat dan Terms & Conditions terlebih dahulu."
          : "Please confirm both the schedule/location and Terms & Conditions checkboxes."
      );
      return;
    }
    setReviewError(null);
    onEnroll();
  };

  const renderDetailAction = () => {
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
    if (enrollmentStatus === "PENDING") {
      return (
        <button
          type="button"
          onClick={onEnroll}
          disabled={isEnrolling}
          className="h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
        >
          {isEnrolling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isId ? "Selesaikan Pembayaran" : "Complete Payment"}
        </button>
      );
    }
    if (badge === "Open Registration") {
      return (
        <button
          type="button"
          onClick={() => {
            setReviewError(null);
            setStep("review");
          }}
          className="h-11 px-5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
        >
          {isId ? "Gabung Sekarang" : "Join Now"}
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

  return (
    <SwipeableDetailPage
      onClose={() => {
        if (step === "terms") {
          setStep("review");
          return;
        }
        if (step === "review") {
          setStep("detail");
          return;
        }
        onClose();
      }}
      style={{ paddingTop: "calc(4.5rem + env(safe-area-inset-top))" }}
      className="profile-detail-scope fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {() =>
        step === "terms" ? (
          <div className="min-h-full flex flex-col">
            <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 py-4 flex-1 space-y-6">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                  {program.title} · Coach {program.coachName}
                </span>
                <h1 className="text-xl sm:text-2xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white leading-tight">
                  {isId ? "Syarat & Ketentuan Coaching" : "Coaching Terms & Conditions"}
                </h1>
              </div>

              <section className="border-t border-zinc-200/80 dark:border-white/10 pt-5">
                <ol className="space-y-2.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 list-decimal list-inside leading-relaxed">
                  {termsItems.map((term, idx) => (
                    <li key={idx}>{term}</li>
                  ))}
                </ol>
              </section>
            </div>

            <footer
              style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}
              className="sticky bottom-0 z-[70] mt-auto w-full bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-white/10 px-5 sm:px-8 pt-3"
            >
              <div className="max-w-2xl mx-auto flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep("review")}
                  className="w-1/3 h-11 border border-zinc-300 dark:border-white/20 text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 text-xs font-semibold uppercase tracking-wider flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
                >
                  {isId ? "Kembali" : "Back"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAgreeTerms(true);
                    setReviewError(null);
                    setStep("review");
                  }}
                  className="w-2/3 h-11 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
                >
                  {isId ? "Setuju & Lanjutkan" : "Agree & Continue"}
                </button>
              </div>
            </footer>
          </div>
        ) : step === "review" ? (
          <div className="min-h-full flex flex-col">
            <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 py-4 flex-1 space-y-6">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                  {formatLabel(program.locationType)} · Coach {program.coachName}
                </span>
                <h1 className="text-xl sm:text-2xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white leading-tight">
                  {program.title}
                </h1>
              </div>

              {/* Order Summary (Box-Free Editorial Layout) */}
              <section className="border-t border-zinc-200/80 dark:border-white/10 pt-5 space-y-4 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                      {isId ? "Waktu & Jadwal" : "Schedule & Timing"}
                    </span>
                    <p className="text-zinc-950 dark:text-white">{scheduleSummary}</p>
                    {program.dailyCommitment && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{program.dailyCommitment}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-4 border-t border-zinc-200/70 dark:border-white/10">
                  <MapPin className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                      {isId ? "Lokasi" : "Location"}
                    </span>
                    <p className="text-zinc-950 dark:text-white">{locationSummary}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-200/70 dark:border-white/10">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                        {isId ? "Metode Pembayaran" : "Payment Method"}
                      </span>
                      <p className="text-xs sm:text-sm text-zinc-950 dark:text-white">
                        QRIS · {isId ? "Mobile Banking & E-Wallet" : "Instant Bank & E-Wallet"}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {isId ? "Dipilih" : "Selected"}
                  </span>
                </div>

                <div className="pt-4 border-t border-zinc-200/70 dark:border-white/10 flex items-baseline justify-between gap-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {isId ? "Total Pembayaran" : "Total Payment"}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg sm:text-xl font-geometric font-semibold text-zinc-950 dark:text-white tabular-nums">
                      {program.price > 0
                        ? formatIdr(program.price)
                        : isId
                          ? "Gratis"
                          : "Free"}
                    </span>
                    {discountPct > 0 && (
                      <span className="text-xs font-mono text-zinc-400 line-through tabular-nums">
                        {formatIdr(actualPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200/70 dark:border-white/10 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreeScheduleLocation}
                      onChange={(e) => {
                        setAgreeScheduleLocation(e.target.checked);
                        if (e.target.checked && agreeTerms) setReviewError(null);
                      }}
                      className="mt-0.5 w-4 h-4 accent-zinc-950 dark:accent-white shrink-0"
                    />
                    <span className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                      {isId
                        ? "Saya menyetujui waktu, jadwal, dan tempat pelaksanaan coaching yang tertera di atas."
                        : "I confirm and agree to the coaching schedule, timing, and location stated above."}
                    </span>
                  </label>

                  <div className="flex items-start gap-2.5">
                    <input
                      id="agree-coaching-terms"
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => {
                        setAgreeTerms(e.target.checked);
                        if (e.target.checked && agreeScheduleLocation) setReviewError(null);
                      }}
                      className="mt-0.5 w-4 h-4 accent-zinc-950 dark:accent-white shrink-0 cursor-pointer"
                    />
                    <span className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                      <label htmlFor="agree-coaching-terms" className="cursor-pointer select-none">
                        {isId
                          ? "Saya telah membaca dan menyetujui "
                          : "I have read and agree to the "}
                      </label>
                      <button
                        type="button"
                        onClick={() => setStep("terms")}
                        className="font-semibold text-zinc-950 dark:text-white underline underline-offset-4 hover:opacity-75 transition cursor-pointer"
                      >
                        Terms &amp; Conditions
                      </button>
                      <label htmlFor="agree-coaching-terms" className="cursor-pointer select-none">
                        {isId ? " coaching program ini." : " of this coaching program."}
                      </label>
                    </span>
                  </div>
                </div>
              </section>

              {reviewError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {reviewError}
                </p>
              )}
            </div>

            <footer
              style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}
              className="sticky bottom-0 z-[70] mt-auto w-full bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-white/10 px-5 sm:px-8 pt-3"
            >
              <div className="max-w-2xl mx-auto flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep("detail")}
                  className="w-1/3 h-11 border border-zinc-300 dark:border-white/20 text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 text-xs font-semibold uppercase tracking-wider flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
                >
                  {isId ? "Kembali" : "Back"}
                </button>
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  disabled={isEnrolling}
                  className="w-2/3 h-11 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  {isEnrolling ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isId ? "Memproses..." : "Processing..."}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {program.price > 0
                          ? isId
                            ? "Lanjut"
                            : "Continue"
                          : isId
                            ? "Konfirmasi & Gabung"
                            : "Confirm & Join"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </footer>
          </div>
        ) : (
          <div className="min-h-full flex flex-col">
            {/* FULL-BLEED HERO BANNER WITH OVERLAID LABELS, TITLE & CLICKABLE INTRO VIDEO */}
            <section className="relative w-full h-56 sm:h-72 shrink-0 overflow-hidden bg-zinc-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={program.coverImage || "/programs/pilates.webp"}
                alt={program.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15" />

              {hasIntroVideo && (
                <button
                  type="button"
                  onClick={() => setVideoOpen(true)}
                  aria-label={
                    isId
                      ? `Putar video perkenalan ${program.title}`
                      : `Play introduction video for ${program.title}`
                  }
                  className="absolute top-4 right-5 sm:right-8 z-20 h-9 px-3.5 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md text-white border border-white/25 inline-flex items-center gap-1.5 text-xs font-medium active:scale-95 transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isId ? "Video Intro" : "Intro Video"}</span>
                </button>
              )}

              <div className="absolute inset-x-0 bottom-0 max-w-2xl mx-auto px-5 sm:px-8 pb-5 sm:pb-7 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block px-2 py-0.5 bg-white text-zinc-950 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    {formatLabel(program.locationType)}
                  </span>
                  <span className="inline-block px-2 py-0.5 bg-black/60 backdrop-blur-md text-white border border-white/20 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    {enrolled ? (isId ? "Terdaftar" : "Enrolled") : badge}
                  </span>
                  {program.category && (
                    <span className="inline-block px-2 py-0.5 bg-black/60 backdrop-blur-md text-white border border-white/20 text-[10px] font-mono font-semibold uppercase tracking-wider">
                      {program.category}
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-2xl font-geometric font-light tracking-tight text-white leading-tight">
                  {program.title}
                </h1>

                <p className="text-xs text-white/80">
                  Coach {program.coachName} ·{" "}
                  {isOnline
                    ? `${totalDays} ${isId ? "modul" : "modules"}`
                    : `${totalDays} ${isId ? "hari" : "days"}`}
                </p>
              </div>
            </section>

            {/* BOX-FREE EDITORIAL DAILY ROADMAP WITH BOTTOM FADE MASK */}
            <div className="max-w-2xl mx-auto w-full px-5 sm:px-8 pt-7 pb-10 flex-1">
              <section className="space-y-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-sm sm:text-base font-geometric font-semibold text-zinc-950 dark:text-white">
                    {isId ? "Rencana Harian" : "Daily Roadmap"}
                  </h2>
                  <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {sortedDays.length || totalDays} {isId ? "hari" : "days"}
                  </span>
                </div>

                {roadmapEntries.length === 0 ? (
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {isId
                      ? "Detail aktivitas harian akan segera tersedia."
                      : "Daily activity details will be available soon."}
                  </p>
                ) : (
                  <div className="relative pb-10 border-t border-zinc-200/80 dark:border-white/10">
                    <ol className="divide-y divide-zinc-200/70 dark:divide-white/10">
                      {roadmapEntries.map((entry) => {
                        if (entry.type === "gap") {
                          return (
                            <li
                              key={entry.key}
                              className="py-3.5 text-[11px] font-mono text-zinc-400 dark:text-zinc-500"
                            >
                              +{entry.count}{" "}
                              {isId
                                ? "hari lainnya"
                                : entry.count === 1
                                  ? "more day"
                                  : "more days"}
                            </li>
                          );
                        }
                        const d = entry.day;
                        const venue =
                          d.onsiteVenue ||
                          (!isOnline ? program.venueAddress || program.city : null);
                        return (
                          <li key={d.dayNumber} className="py-4 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                              <span className="uppercase tracking-wider">
                                {isId ? `Hari ${d.dayNumber}` : `Day ${d.dayNumber}`}
                              </span>
                              <span>{dayLabel(d.dayType, isId)}</span>
                            </div>

                            <p className="text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white leading-relaxed">
                              {d.eventTitle || d.title}
                            </p>

                            {(d.eventDetails || d.onsiteSchedule || venue) && (
                              <div className="space-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                                {d.eventDetails && <p>{d.eventDetails}</p>}
                                {d.onsiteSchedule && (
                                  <p className="font-mono text-[11px]">{d.onsiteSchedule}</p>
                                )}
                                {venue && (
                                  <p className="inline-flex items-center gap-1">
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

                    {/* Bottom Fade Mask */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#FAFAFA] via-[#FAFAFA]/80 to-transparent dark:from-[#08090b] dark:via-[#08090b]/80"
                    />
                  </div>
                )}
              </section>
            </div>

            {/* STICKY FOOTER: PRICE & JOIN NOW */}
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

                <div className="shrink-0">{renderDetailAction()}</div>
              </div>
            </footer>

            {videoOpen && hasIntroVideo && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={program.title}
                onClick={() => setVideoOpen(false)}
                className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl bg-[#FAFAFA] dark:bg-[#111216] border border-zinc-200/80 dark:border-white/15 shadow-2xl overflow-hidden"
                >
                  <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-zinc-200/70 dark:border-white/10">
                    <div className="min-w-0">
                      <p className="card-title text-zinc-950 dark:text-white truncate">
                        {program.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        Coach {program.coachName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVideoOpen(false)}
                      aria-label={isId ? "Tutup" : "Close"}
                      className="w-8 h-8 inline-flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <ProgramIntroVideoPlayer
                    videoUrl={program.introVideoUrl}
                    fallbackImage={program.coverImage}
                    coachName={program.coachName}
                    programTitle={program.title}
                  />
                </div>
              </div>
            )}
          </div>
        )
      }
    </SwipeableDetailPage>
  );
}
