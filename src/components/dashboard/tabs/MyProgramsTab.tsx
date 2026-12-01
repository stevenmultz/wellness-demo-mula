"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Compass } from "lucide-react";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import {
  BrandWordmark,
  EmptyState,
  FloatingHeader,
  HeaderProfileButton,
  type HeaderProfileMenuActions,
} from "./shared";
import {
  FillDumbbellIcon,
  FillHeartIcon,
  FillLockIcon,
  FillUsersIcon,
} from "./sharedFillIcons";
import type { MyPlanIndexItem } from "./my-plan/myPlanUtils";

export function MyProgramsTab({
  headerVisible,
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
  const { locale, t } = useLocale();
  const isId = locale === "id";

  const [typeFilter, setTypeFilter] = useState<"all" | "online" | "hybrid">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "done" | "completed">("all");

  const filteredPrograms = enrolledPrograms.filter((prog) => {
    if (typeFilter !== "all") {
      const loc = (prog.locationType || "ONLINE").toUpperCase();
      if (typeFilter === "online" && loc !== "ONLINE") return false;
      if (typeFilter === "hybrid" && loc !== "HYBRID" && loc !== "ONSITE") return false;
    }

    const isEnded = Boolean(prog.isCompleted);
    const hasPending = !isEnded && !prog.isUpcoming && (prog.pendingTasksCount ?? 0) > 0;
    const isDoneToday =
      !isEnded && !prog.isUpcoming && !hasPending && (prog.currentDayNumber || 0) > 0;

    if (statusFilter === "completed") return isEnded;
    if (statusFilter === "todo") return !isEnded && !isDoneToday;
    if (statusFilter === "done") return isDoneToday;
    return true;
  });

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

      <div className="w-full flex-1 flex flex-col space-y-4 sm:space-y-5 pb-16 pt-1">
        {/* Page Heading + Explore Shortcut */}
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-geometric font-medium tracking-tight text-zinc-950 dark:text-white leading-tight">
              My Program
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Kelola jadwal latihan, progres hari aktif, dan tugas dari program Anda."
                : "Manage your enrolled cohorts, daily sessions, and coach checkpoints."}
            </p>
          </div>

          <button
            type="button"
            onClick={onExplore}
            aria-label={isId ? "Jelajahi program baru" : "Explore new programs"}
            title={isId ? "Jelajahi program baru" : "Explore new programs"}
            className="shrink-0 h-9 px-3.5 rounded-full bg-white dark:bg-[#141414] border border-zinc-200/90 dark:border-white/10 hover:border-zinc-400 text-xs font-geometric font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
          >
            <span>{isId ? "Explore" : "Explore"}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Filters */}
        {enrolledPrograms.length > 0 && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              role="tablist"
              aria-label="Filter programs by mode"
              className="inline-flex items-center gap-1 rounded-xl p-1 bg-zinc-200/70 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-white/10"
            >
              {(
                [
                  { key: "all", label: isId ? "Semua" : "All" },
                  { key: "online", label: "Online" },
                  { key: "hybrid", label: "Hybrid" },
                ] as const
              ).map(({ key, label }) => {
                const active = typeFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(key)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition active:scale-[0.98] cursor-pointer ${
                      active
                        ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              role="tablist"
              aria-label="Filter programs by status"
              className="inline-flex items-center gap-1 rounded-xl p-1 bg-zinc-200/70 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-white/10 overflow-x-auto no-scrollbar"
            >
              {(
                [
                  { key: "all", label: isId ? "Semua" : "All" },
                  { key: "todo", label: isId ? "Belum" : "To Do" },
                  { key: "done", label: isId ? "Hari Ini Selesai" : "Done Today" },
                  { key: "completed", label: isId ? "Tamat" : "Completed" },
                ] as const
              ).map(({ key, label }) => {
                const active = statusFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(key)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition active:scale-[0.98] cursor-pointer ${
                      active
                        ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Enrolled Programs List */}
        {enrolledPrograms.length === 0 ? (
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
          <div className="w-full rounded-2xl bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {isId
              ? "Tidak ada program yang sesuai filter."
              : "No programs match the selected filter."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPrograms.map((prog) => {
              const isEnded = Boolean(prog.isCompleted);
              const dayType = (prog.todayDayType || "").toUpperCase();
              const isRest = dayType === "REST_DAY";
              const isConnect =
                dayType !== "TRAINING_DAY" && dayType !== "REST_DAY" && Boolean(dayType);
              const dayTypeLabel = isEnded
                ? isId
                  ? "Program Selesai"
                  : "Completed"
                : prog.isUpcoming
                  ? isId
                    ? "Segera Dimulai"
                    : "Upcoming"
                  : isRest
                    ? isId
                      ? "Hari Istirahat"
                      : "Rest Day"
                    : isConnect
                      ? isId
                        ? "Hari Pertemuan"
                        : "Connect Day"
                      : isId
                        ? "Hari Latihan"
                        : "Training Day";
              const locLabel =
                (prog.locationType || "ONLINE").toUpperCase() === "HYBRID"
                  ? "Hybrid"
                  : (prog.locationType || "").toUpperCase() === "ONSITE"
                    ? "Onsite"
                    : "Online";
              const orgLabel = prog.organizationName || prog.coachName || "Community";
              const metaLine = [orgLabel, prog.category || null, locLabel]
                .filter(Boolean)
                .join(" · ");
              const isCoreDone = isEnded || Boolean(prog.todayCoreTaskDone);
              const isCorePending = !isEnded && !prog.isUpcoming && !isCoreDone;
              const TaskFillIcon = prog.isUpcoming
                ? FillLockIcon
                : isRest
                  ? FillHeartIcon
                  : isConnect
                    ? FillUsersIcon
                    : FillDumbbellIcon;
              const taskWidgetTitle = isEnded
                ? isId
                  ? "Ringkasan"
                  : "Overview"
                : prog.isUpcoming
                  ? isId
                    ? "Segera"
                    : "Upcoming"
                  : isRest
                    ? "Rest Activity"
                    : isConnect
                      ? "Connect"
                      : "Online Training";
              const taskWidgetDuration = isEnded
                ? isId
                  ? "Selesai"
                  : "Completed"
                : prog.isUpcoming
                  ? isId
                    ? "Terkunci"
                    : "Locked"
                  : isRest || isConnect
                    ? "2 min"
                    : "15 min";

              return (
                <div
                  key={prog.programId}
                  className="relative w-full rounded-2xl overflow-hidden bg-zinc-900"
                >
                  <div className="absolute inset-0 pointer-events-none">
                    {prog.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prog.coverImage}
                        alt=""
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-900" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10" />
                  </div>

                  <div className="relative z-10 grid grid-cols-[1fr_118px] sm:grid-cols-[1fr_144px] items-stretch gap-2.5 p-3 sm:p-3.5 min-h-[128px] sm:min-h-[136px]">
                    {/* Left Side: Program Overview (Opens Program Detail) */}
                    <button
                      type="button"
                      onClick={() => onOpenProgram(prog.programId)}
                      className="group p-1 sm:p-1.5 flex flex-col justify-between text-left text-white min-w-0 transition active:opacity-85 cursor-pointer"
                    >
                      <span className="text-[11px] font-mono font-medium text-white/95 drop-shadow-xs truncate w-full">
                        {prog.isUpcoming || isEnded
                          ? dayTypeLabel
                          : `${isId ? "Hari" : "Day"} ${prog.currentDayNumber || 1}/${Math.max(prog.totalDays || prog.dayCount || 1, prog.currentDayNumber || 1)} · ${dayTypeLabel}`}
                      </span>

                      <div className="pt-4 w-full min-w-0 space-y-0.5">
                        <p className="text-sm sm:text-base font-geometric font-semibold text-white drop-shadow-xs leading-snug line-clamp-2 group-hover:opacity-95">
                          {prog.title}
                        </p>
                        <p className="text-[11px] font-sans text-white/85 drop-shadow-xs truncate">
                          {metaLine}
                        </p>
                      </div>
                    </button>

                    {/* Right Side: Today's Task Pod (#ececea habit style when pending) */}
                    <button
                      type="button"
                      disabled={prog.isUpcoming}
                      onClick={() =>
                        isEnded
                          ? onOpenProgram(prog.programId)
                          : onOpenProgramTask(prog.programId)
                      }
                      aria-label={`${taskWidgetTitle} - ${prog.title}`}
                      className={`group relative w-full h-full rounded-xl p-3 flex flex-col justify-between text-left transition cursor-pointer disabled:cursor-default ${
                        prog.isUpcoming
                          ? "bg-black/45 text-white/65 opacity-80"
                          : isCoreDone
                            ? "bg-black/50 hover:bg-black/60 text-white active:scale-[0.98]"
                            : "bg-[#ececea] dark:bg-zinc-900/90 hover:bg-[#e5e5e2] dark:hover:bg-zinc-800 text-zinc-950 dark:text-white active:scale-[0.98]"
                      }`}
                    >
                      <div className="w-full flex items-center justify-start">
                        <span className="relative inline-flex items-center justify-center shrink-0">
                          <TaskFillIcon className="w-5 h-5" />
                          {isCorePending && (
                            <span
                              aria-label="Not completed"
                              className="semantic-badge-box absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--semantic-red-dot)] ring-2 ring-[#ececea] dark:ring-zinc-900"
                            />
                          )}
                          {isCoreDone && !prog.isUpcoming && (
                            <span
                              aria-label="Completed"
                              className="semantic-badge-box absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-[var(--semantic-green)] text-white ring-2 ring-black/60 flex items-center justify-center"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="pt-2.5 w-full min-w-0 space-y-0.5">
                        <span
                          className={`block text-xs font-geometric font-semibold leading-tight truncate w-full ${
                            prog.isUpcoming
                              ? "text-white/75"
                              : isCoreDone
                                ? "text-white"
                                : "text-zinc-950 dark:text-white"
                          }`}
                        >
                          {taskWidgetTitle}
                        </span>
                        <span
                          className={`block text-[10px] font-mono leading-normal truncate ${
                            prog.isUpcoming
                              ? "text-white/50"
                              : isCoreDone
                                ? "text-white/70"
                                : "text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          {isCoreDone && !isEnded
                            ? isId
                              ? "Selesai"
                              : "Done"
                            : taskWidgetDuration}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
