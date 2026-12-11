"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Compass } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import {
  EmptyState,
  formatDateWib,
  type HeaderProfileMenuActions,
} from "./shared";
import type { MyPlanIndexItem } from "./my-plan/myPlanUtils";

type CoachingStatusFilter = "all" | "active" | "completed";
type CoachingFormatTab = "online" | "hybrid" | "onsite";

export function MyProgramsTab({
  headerVisible: _headerVisible,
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

  const [statusFilter, setStatusFilter] = useState<CoachingStatusFilter>("all");
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [formatTab, setFormatTab] = useState<CoachingFormatTab>("online");

  const statusFilteredPrograms = useMemo(() => {
    return enrolledPrograms.filter((prog) => {
      const isEnded = Boolean(prog.isCompleted);
      if (statusFilter === "active") return !isEnded;
      if (statusFilter === "completed") return isEnded;
      return true;
    });
  }, [enrolledPrograms, statusFilter]);

  const tabCounts = useMemo(() => {
    let online = 0;
    let hybrid = 0;
    let onsite = 0;
    for (const p of statusFilteredPrograms) {
      const loc = (p.locationType || "ONLINE").toUpperCase();
      if (loc === "HYBRID") hybrid += 1;
      else if (loc === "ONSITE") onsite += 1;
      else online += 1;
    }
    return { online, hybrid, onsite };
  }, [statusFilteredPrograms]);

  const filteredPrograms = useMemo(() => {
    return statusFilteredPrograms.filter((prog) => {
      const loc = (prog.locationType || "ONLINE").toUpperCase();
      if (formatTab === "online") return loc === "ONLINE";
      if (formatTab === "hybrid") return loc === "HYBRID";
      return loc === "ONSITE";
    });
  }, [statusFilteredPrograms, formatTab]);

  const statusOptions: Array<{ key: CoachingStatusFilter; label: string }> = [
    { key: "all", label: isId ? "Semua" : "All" },
    { key: "active", label: isId ? "Aktif" : "Active" },
    { key: "completed", label: isId ? "Selesai" : "Completed" },
  ];

  const activeStatusLabel =
    statusOptions.find((o) => o.key === statusFilter)?.label || (isId ? "Semua" : "All");

  return (
    <>
      <div className="w-full flex-1 flex flex-col space-y-5 pb-16 pt-1">
        {/* Header: My Coaching + Status Filter Dropdown on the right end */}
        <section className="space-y-3.5">
          <div className="w-full flex items-center justify-between gap-3 py-1">
            <h1 className="text-2xl sm:text-3xl font-geometric font-medium tracking-tight text-zinc-950 dark:text-white leading-tight">
              My Coaching
            </h1>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setStatusMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={statusMenuOpen}
                className="h-9 px-3 bg-white dark:bg-white/[0.06] hover:bg-zinc-100 dark:hover:bg-white/10 border border-zinc-200/80 dark:border-white/10 text-xs font-geometric font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{activeStatusLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                    statusMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {statusMenuOpen && (
                <div
                  role="menu"
                  aria-label={isId ? "Filter status coaching" : "Filter coaching status"}
                  className="dashboard-nav-boxed absolute right-0 top-[calc(100%+0.35rem)] min-w-[144px] bg-white dark:bg-[#141418] border border-zinc-200/90 dark:border-white/15 shadow-xl py-1 z-[60]"
                >
                  {statusOptions.map((opt) => {
                    const selected = statusFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          setStatusFilter(opt.key);
                          setStatusMenuOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-xs font-geometric flex items-center justify-between gap-2 transition cursor-pointer ${
                          selected
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold"
                            : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 3 Coaching Format Tabs Only: Online | Hybrid | Onsite */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: "online", label: "Online", count: tabCounts.online },
                { key: "hybrid", label: "Hybrid", count: tabCounts.hybrid },
                { key: "onsite", label: "Onsite", count: tabCounts.onsite },
              ] as const
            ).map((tab) => {
              const active = formatTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFormatTab(tab.key)}
                  className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-geometric font-semibold whitespace-nowrap active:scale-[0.98] transition cursor-pointer ${
                    active
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                      : "bg-white dark:bg-white/[0.06] hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-950 dark:text-zinc-200 border border-zinc-200/80 dark:border-white/10"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? "opacity-80" : "text-zinc-500 dark:text-zinc-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Explore-Style Program Banner Cards */}
        {isLoading && enrolledPrograms.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="status" aria-label="Loading programs">
            <div className="h-64 skeleton-block" />
            <div className="h-64 skeleton-block" />
          </div>
        ) : enrolledPrograms.length === 0 ? (
          <EmptyState
            title={t.myPlan.emptyAllTitle}
            description={t.myPlan.emptyAllDesc}
            action={
              <button
                type="button"
                onClick={onExplore}
                className="px-4 py-2.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isId ? "Jelajahi Coaching" : "Explore Coaching"}</span>
              </button>
            }
          />
        ) : filteredPrograms.length === 0 ? (
          <div className="w-full bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 p-8 text-center space-y-3">
            <p className="text-sm font-geometric font-medium text-zinc-900 dark:text-white">
              {statusFilter === "completed"
                ? isId
                  ? "Belum ada coaching yang selesai"
                  : "No completed coaching yet"
                : isId
                  ? "Belum ada coaching di kategori ini"
                  : "No coaching in this category"}
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="px-4 py-2 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isId ? "Jelajahi Coaching" : "Explore Coaching"}</span>
            </button>
          </div>
        ) : (
          <div className="columns-2 gap-3 sm:gap-3.5 space-y-3 sm:space-y-3.5">
            {filteredPrograms.map((prog) => {
              const isEnded = Boolean(prog.isCompleted);
              const locLabel =
                (prog.locationType ||"ONLINE").toUpperCase() === "HYBRID"
                  ? "Hybrid"
                  : (prog.locationType ||"").toUpperCase() === "ONSITE"
                    ? "Onsite"
                    : "Online";
              const orgLabel = prog.organizationName || prog.coachName ||"Community";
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
                    .join(" ·")
                : prog.isUpcoming
                  ? [
                      orgLabel,
                      prog.startDate
                        ? `${isId ? "Mulai" : "Starts"} ${formatDateWib(prog.startDate)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" ·")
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
                      .join(" ·");

              return (
                <button
                  key={prog.programId}
                  type="button"
                  onClick={() => onOpenProgram(prog.programId)}
                  className="group break-inside-avoid relative w-full overflow-hidden bg-zinc-900 text-left block active:scale-[0.98] transition cursor-pointer"
                >
                  {prog.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prog.coverImage}
                      alt={prog.title}
                      loading="lazy"
                      className="w-full h-auto block object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full aspect-[4/3] bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-900" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

                  {/* Top Badges — Matches Explore Card Aesthetic */}
                  <div className="absolute top-3 inset-x-3.5 flex items-center justify-between gap-2 z-10">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="px-2 py-0.5 text-[10px] font-semibold font-mono uppercase bg-white text-zinc-950 shadow-xs">
                        {locLabel}
                      </span>
                      {prog.category && (
                        <span className="px-2 py-0.5 text-[10px] font-medium font-mono bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-2xs truncate max-w-[120px]">
                          {prog.category}
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 px-2 py-0.5 text-[10px] font-mono font-semibold bg-black/65 backdrop-blur-md text-white border border-white/20 inline-flex items-center gap-1">
                      {hasPending && (
                        <span className="semantic-badge-box w-1.5 h-1.5 bg-[var(--semantic-red-dot)]" />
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
