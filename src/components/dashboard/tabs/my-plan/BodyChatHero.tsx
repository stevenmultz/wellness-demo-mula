"use client";

import { Flame } from "lucide-react";
import { FillDumbbellIcon } from "../sharedFillIcons";

export function BodyChatHero({
  isId,
  isLoading = false,
  userName,
  healthPercent = 0,
  joinedProgramsCount = 0,
  streakDays = 0,
  graceDaysRemaining = 7,
  onOpenProfile,
  onOpenPrograms,
}: {
  isId: boolean;
  isLoading?: boolean;
  userName?: string | null;
  healthPercent?: number;
  joinedProgramsCount?: number;
  streakDays?: number;
  graceDaysRemaining?: number;
  onOpenProfile?: () => void;
  onOpenPrograms?: () => void;
}) {
  const displayName = (userName || "Member").trim() || "Member";
  const safePercent = Math.max(0, Math.min(100, Math.round(healthPercent)));
  const inGraceWindow = streakDays > 0 && graceDaysRemaining < 7;

  return (
    <section className="w-full py-3 sm:py-4 px-1 flex flex-col items-center text-center space-y-4">
      {/* Greeting */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="max-w-full px-3 py-1 rounded-full hover:bg-zinc-200/50 active:opacity-80 transition cursor-pointer"
      >
        <p className="text-sm sm:text-base font-geometric font-medium tracking-tight text-zinc-700 truncate">
          Hi, <span className="font-semibold text-zinc-950">{displayName}</span>
        </p>
      </button>

      {/* Centered Overall Current Health Percentage */}
      <div className="space-y-2">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-zinc-500 block">
          {isId ? "Kesehatan Saat Ini" : "Current Health"}
        </span>
        {isLoading ? (
          <div className="space-y-2.5 py-0.5" role="status" aria-label="Loading health metrics">
            <div className="h-12 w-28 mx-auto rounded-2xl skeleton-block" />
            <div className="w-36 mx-auto h-1.5 rounded-full skeleton-block" />
          </div>
        ) : (
          <>
            <div className="text-5xl sm:text-6xl font-geometric font-light tracking-tight tabular-nums text-zinc-950 leading-none">
              {safePercent}
              <span className="text-2xl sm:text-3xl font-mono text-zinc-500 ml-0.5">%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={safePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={
                isId
                  ? `Persentase kesehatan saat ini ${safePercent}%`
                  : `Current overall health ${safePercent}%`
              }
              className="w-36 mx-auto h-1.5 rounded-full bg-[#E4E4E1] overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-zinc-950 transition-all duration-300"
                style={{ width: `${safePercent}%` }}
              />
            </div>
          </>
        )}
      </div>

      {/* Joined Programs Count + 7-Day Grace Streak */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 pt-0.5">
          <div className="h-7 w-24 rounded-full skeleton-block" />
          <div className="h-7 w-24 rounded-full skeleton-block" />
        </div>
      ) : (
      <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={onOpenPrograms}
          className="h-7 px-2.5 rounded-full bg-[#F0F0EE] border border-zinc-200/80 inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold text-zinc-900 active:scale-95 transition cursor-pointer"
        >
          <FillDumbbellIcon className="w-3.5 h-3.5 shrink-0 text-zinc-700" />
          <span className="font-mono tabular-nums">{joinedProgramsCount}</span>
          <span>{isId ? "Program" : joinedProgramsCount === 1 ? "Program" : "Programs"}</span>
        </button>

        <span
          title={
            isId
              ? "Streak tetap terjaga dengan masa toleransi (grace period) hingga 7 hari"
              : "Streak stays active with a 7-day (1-week) grace period"
          }
          className="h-7 px-2.5 rounded-full bg-[#F0F0EE] border border-zinc-200/80 inline-flex items-center gap-1.5 text-[11px] font-geometric font-semibold text-zinc-900"
        >
          <Flame
            className={`w-3.5 h-3.5 shrink-0 ${
              streakDays > 0 ? "text-zinc-900 fill-zinc-900" : "text-zinc-400"
            }`}
          />
          <span className="font-mono tabular-nums">{streakDays}</span>
          <span>
            {isId
              ? "Hari Streak"
              : streakDays === 1
                ? "Day Streak"
                : "Days Streak"}
          </span>
          {inGraceWindow && (
            <span className="text-[10px] font-mono font-normal text-zinc-500">
              ({graceDaysRemaining}d grace)
            </span>
          )}
        </span>
      </div>
      )}
    </section>
  );
}
