"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Compass, History } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import {
  BrandWordmark,
  EmptyState,
  FloatingHeader,
  HeaderProfileButton,
  formatDateWib,
  type HeaderProfileMenuActions,
} from "./shared";
import type { MyPlanIndexItem } from "./my-plan/myPlanUtils";

type ProgramStatusTab = "all" | "active" | "upcoming" | "history";

export function MyProgramsTab({
  headerVisible,
  isLoading = false,
  enrolledPrograms,
  onOpenProgram,
  onOpenProgramTask,
  onExplore,
  profileAvatarUrl,
  profileName,
  profileEmail,
  onOpenProfile,
  profileMenuActions,
}: {
  headerVisible: boolean;
  isLoading?: boolean;
  enrolledPrograms: MyPlanIndexItem[];
  onOpenProgram: (programId: string) => void;
  onOpenProgramTask: (programId: string) => void;
  onExplore: () => void;
  profileAvatarUrl?: string | null;
  profileName?: string | null;
  profileEmail?: string | null;
  onOpenProfile?: () => void;
  profileMenuActions?: HeaderProfileMenuActions;
}) {
  void onOpenProgramTask;
  const { locale, t } = useLocale();
  const isId = locale === "id";

  const [statusTab, setStatusTab] = useState<ProgramStatusTab>("all");
  const [formatFilter, setFormatFilter] = useState<"all" | "online" | "hybrid">("all");

  const counts = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let history = 0;
    for (const p of enrolledPrograms) {
      if (p.isCompleted) history += 1;
      else if (p.isUpcoming) upcoming += 1;
      else active += 1;
    }
    return {
      all: enrolledPrograms.length,
      active,
      upcoming,
      history,
    };
  }, [enrolledPrograms]);

  const filteredPrograms = useMemo(() => {
    return enrolledPrograms.filter((prog) => {
      if (formatFilter !== "all") {
        const loc = (prog.locationType || "ONLINE").toUpperCase();
        if (formatFilter === "online" && loc !== "ONLINE") return false;
        if (formatFilter === "hybrid" && loc !== "HYBRID" && loc !== "ONSITE") return false;
      }

      const isEnded = Boolean(prog.isCompleted);
      if (statusTab === "history") return isEnded;
      if (statusTab === "upcoming") return !isEnded && Boolean(prog.isUpcoming);
      if (statusTab === "active") return !isEnded && !prog.isUpcoming;
      return true;
    });
  }, [enrolledPrograms, formatFilter, statusTab]);

  const statusChips: Array<{ key: ProgramStatusTab; label: string; count: number }> = [
    { key: "all", label: isId ? "Semua" : "All", count: counts.all },
    { key: "active", label: isId ? "Aktif" : "Active", count: counts.active },
    { key: "upcoming", label: isId ? "Segera" : "Upcoming", count: counts.upcoming },
    { key: "history", label: isId ? "History" : "History", count: counts.history },
  ];

  return (
    <>
      <FloatingHeader visible={headerVisible}>
        <BrandWordmark />
        <HeaderProfileButton
          avatarUrl={profileAvatarUrl}
          fullName={profileName}
          email={profileEmail}
          onClick={() => onOpenProfile?.()}
          menuActions={profileMenuActions}
        />
      </FloatingHeader>

      <div className="w-full flex-1 flex flex-col space-y-5 pb-16 pt-1">
        {/* Explore-Style Full-Width Heading + Explore Shortcut */}
        <section className="space-y-3.5">
          <button
            type="button"
            onClick={onExplore}
            className="group w-full flex items-center justify-between gap-3 py-1 text-left active:opacity-80 transition cursor-pointer"
          >
            <h1 className="text-2xl sm:text-3xl font-geometric font-medium tracking-tight text-zinc-950 dark:text-white leading-tight">
              My Program
            </h1>
            <span className="shrink-0 h-8 px-3 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200/80 text-xs font-geometric font-semibold text-zinc-900 inline-flex items-center gap-1 transition">
              <span>Explore</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Explore-Style Horizontal Filter Chips (Including History / Past Programs) */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
            style={{ scrollbarWidth: "none" }}
          >
            {statusChips.map((chip) => {
              const active = statusTab === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setStatusTab(chip.key)}
                  className={`h-10 px-4 shrink-0 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-geometric font-semibold whitespace-nowrap active:scale-[0.98] transition cursor-pointer ${
                    active
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "bg-white hover:bg-zinc-100 text-zinc-950 border border-zinc-200/80"
                  }`}
                >
                  {chip.key === "history" && <History className="w-3.5 h-3.5 shrink-0" />}
                  <span>{chip.label}</span>
                  {chip.count > 0 && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? "opacity-80" : "text-zinc-500"
                      }`}
                    >
                      {chip.count}
                    </span>
                  )}
                </button>
              );
            })}

            {(["online", "hybrid"] as const).map((fmt) => {
              const active = formatFilter === fmt;
              const label = fmt === "online" ? "Online" : "Hybrid";
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter((prev) => (prev === fmt ? "all" : fmt))}
                  className={`h-10 px-3.5 shrink-0 rounded-xl inline-flex items-center text-xs sm:text-sm font-geometric font-semibold whitespace-nowrap active:scale-[0.98] transition cursor-pointer ${
                    active
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "bg-white hover:bg-zinc-100 text-zinc-950 border border-zinc-200/80"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Explore-Style Program Banner Cards */}
        {isLoading && enrolledPrograms.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="status" aria-label="Loading programs">
            <div className="h-64 rounded-2xl skeleton-block" />
            <div className="h-64 rounded-2xl skeleton-block" />
          </div>
        ) : enrolledPrograms.length === 0 ? (
          <EmptyState
            title={t.myPlan.emptyAllTitle}
            description={t.myPlan.emptyAllDesc}
            action={
              <button
                type="button"
                onClick={onExplore}
                className="px-4 py-2.5 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isId ? "Jelajahi Program" : "Explore Programs"}</span>
              </button>
            }
          />
        ) : filteredPrograms.length === 0 ? (
          <div className="w-full rounded-2xl bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 p-8 text-center space-y-2">
            <p className="text-sm font-geometric font-medium text-zinc-900 dark:text-white">
              {statusTab === "history"
                ? isId
                  ? "Belum ada riwayat program yang selesai"
                  : "No past program history yet"
                : isId
                  ? "Tidak ada program pada kategori ini"
                  : "No programs in this filter"}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {statusTab === "history"
                ? isId
                  ? "Program yang telah Anda selesaikan di masa lalu akan tersimpan di sini."
                  : "Every program cohort you complete will appear here in your history."
                : isId
                  ? "Coba pilih filter lain atau jelajahi program baru di Explore."
                  : "Try switching filters or browse new cohorts in Explore."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredPrograms.map((prog) => {
              const isEnded = Boolean(prog.isCompleted);
              const locLabel =
                (prog.locationType || "ONLINE").toUpperCase() === "HYBRID"
                  ? "Hybrid"
                  : (prog.locationType || "").toUpperCase() === "ONSITE"
                    ? "Onsite"
                    : "Online";
              const orgLabel = prog.organizationName || prog.coachName || "Community";
              const totalDays = Math.max(
                prog.totalDays || prog.dayCount || 1,
                prog.currentDayNumber || 1
              );
              const hasPending = !isEnded && !prog.isUpcoming && (prog.pendingTasksCount ?? 0) > 0;
              const isDoneToday =
                !isEnded && !prog.isUpcoming && !hasPending && (prog.currentDayNumber || 0) > 0;

              const statusBadgeText = isEnded
                ? isId
                  ? "History · Selesai"
                  : "History · Completed"
                : prog.isUpcoming
                  ? isId
                    ? "Segera Dimulai"
                    : "Upcoming"
                  : `${isId ? "Hari" : "Day"} ${prog.currentDayNumber || 1}/${totalDays}`;

              const bottomMeta = isEnded
                ? [
                    orgLabel,
                    prog.endDate
                      ? formatDateWib(prog.endDate, { month: "short", year: "numeric" })
                      : `${prog.completedDays || totalDays}/${totalDays} ${isId ? "Hari" : "Days"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : prog.isUpcoming
                  ? [
                      orgLabel,
                      prog.startDate
                        ? `${isId ? "Mulai" : "Starts"} ${formatDateWib(prog.startDate)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : [
                      orgLabel,
                      hasPending
                        ? isId
                          ? `${prog.pendingTasksCount} tugas hari ini`
                          : `${prog.pendingTasksCount} task today`
                        : isDoneToday
                          ? isId
                            ? "Selesai hari ini"
                            : "Done today"
                          : `${prog.completedDays}/${totalDays} ${isId ? "Hari" : "Days"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ");

              return (
                <button
                  key={prog.programId}
                  type="button"
                  onClick={() => onOpenProgram(prog.programId)}
                  className="group relative w-full h-[176px] sm:h-[192px] rounded-2xl overflow-hidden bg-zinc-900 text-left block active:scale-[0.98] transition cursor-pointer"
                >
                  {prog.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prog.coverImage}
                      alt={prog.title}
                      className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-900" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

                  {/* Top Badges — Matches Explore Card Aesthetic */}
                  <div className="absolute top-3 inset-x-3.5 flex items-center justify-between gap-2 z-10">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold font-mono uppercase bg-white text-zinc-950 shadow-xs">
                        {locLabel}
                      </span>
                      {prog.category && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium font-mono bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-2xs truncate max-w-[120px]">
                          {prog.category}
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-black/65 backdrop-blur-md text-white border border-white/20 inline-flex items-center gap-1">
                      {hasPending && (
                        <span className="semantic-badge-box w-1.5 h-1.5 rounded-full bg-[var(--semantic-red-dot)]" />
                      )}
                      {isDoneToday && <Check className="w-2.5 h-2.5 stroke-[3] text-emerald-400" />}
                      <span>{statusBadgeText}</span>
                    </span>
                  </div>

                  {/* Bottom Title + Community/History Meta — Matches Explore Card Aesthetic */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex flex-col justify-end gap-0.5 z-10">
                    <h3 className="text-sm sm:text-base font-geometric font-semibold text-white leading-snug line-clamp-1">
                      {prog.title}
                    </h3>
                    <span className="text-xs font-mono font-medium text-white/85 truncate">
                      {bottomMeta}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
