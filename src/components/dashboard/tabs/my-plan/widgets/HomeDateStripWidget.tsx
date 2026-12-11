"use client";

import type { MutableRefObject, RefObject } from "react";

export interface DateStripSlot {
  dateKey: string;
  offset: number;
  monthLabel: string;
  dayLabel: string;
  year: number;
  month: number;
  isFuture: boolean;
  isToday: boolean;
  isSelectedCenter: boolean;
  isVisibleWindow: boolean;
}

export function HomeDateStripWidget({
  isId,
  isFeatureLocked,
  centeredNineDates,
  stripTrackRef,
  dateSwipeStartXRef,
  onSelectDate,
  onOpenCalendar,
}: {
  isId: boolean;
  isFeatureLocked: boolean;
  centeredNineDates: DateStripSlot[];
  stripTrackRef: RefObject<HTMLDivElement>;
  dateSwipeStartXRef: MutableRefObject<number | null>;
  onSelectDate: (dateKey: string) => void;
  onOpenCalendar: (year: number, month: number) => void;
}) {
  return (
    <div
      onTouchStart={(e) => {
        e.stopPropagation();
        dateSwipeStartXRef.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        e.stopPropagation();
        const startX = dateSwipeStartXRef.current;
        dateSwipeStartXRef.current = null;
        if (startX === null || isFeatureLocked) return;
        const deltaX = e.changedTouches[0].clientX - startX;
        if (Math.abs(deltaX) < 32) return;
        const targetOffset = deltaX > 0 ? -1 : 1;
        const targetSlot = centeredNineDates.find((s) => s.offset === targetOffset);
        if (targetSlot && !targetSlot.isFuture) {
          onSelectDate(targetSlot.dateKey);
        }
      }}
      style={{
        WebkitMaskImage:
          "linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 14%, black 24%, black 76%, rgba(0,0,0,0.75) 86%, rgba(0,0,0,0.2) 100%)",
        maskImage:
          "linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 14%, black 24%, black 76%, rgba(0,0,0,0.75) 86%, rgba(0,0,0,0.2) 100%)",
      }}
      className={`relative w-full overflow-hidden select-none ${
        isFeatureLocked ? "opacity-65 pointer-events-none" : ""
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-14 z-20 bg-gradient-to-r from-zinc-950/12 via-zinc-950/[0.04] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-14 z-20 bg-gradient-to-l from-zinc-950/12 via-zinc-950/[0.04] to-transparent"
      />

      {/* Fixed Center Active Backdrop Pill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[40%] w-[20%] px-0.5 sm:px-1 z-0"
      >
        <div className="date-pill-bell w-full h-full border-0 bg-zinc-950/10 dark:bg-white/20 backdrop-blur-md" />
      </div>

      <div
        ref={stripTrackRef}
        style={{ transform: "translate3d(-40%, 0, 0)" }}
        className="relative z-10 flex items-stretch will-change-transform"
      >
        {centeredNineDates.map((slot) => {
          const isDisabled = isFeatureLocked || slot.isFuture || !slot.isVisibleWindow;
          return (
            <div
              key={slot.dateKey}
              style={{ flex: "0 0 20%" }}
              className="px-0.5 sm:px-1 shrink-0"
            >
              <button
                type="button"
                disabled={isDisabled}
                tabIndex={slot.isVisibleWindow ? 0 : -1}
                aria-hidden={!slot.isVisibleWindow || undefined}
                onClick={() => {
                  if (isDisabled) return;
                  if (slot.isSelectedCenter) {
                    onOpenCalendar(slot.year, slot.month);
                  } else {
                    onSelectDate(slot.dateKey);
                  }
                }}
                aria-pressed={slot.isSelectedCenter}
                aria-label={
                  slot.isFuture
                    ? `${slot.monthLabel} ${slot.dayLabel} (${isId ? "Akan datang" : "Upcoming"})`
                    : slot.isSelectedCenter
                      ? `${slot.monthLabel} ${slot.dayLabel}${slot.isToday ? (isId ? " · Hari ini" : " · Today") : ""} — ${isId ? "Buka kalender" : "Open calendar"}`
                      : `${slot.monthLabel} ${slot.dayLabel}${slot.isToday ? (isId ? " · Hari ini" : " · Today") : ""} — ${isId ? "Pindah ke tanggal ini" : "Switch to this date"}`
                }
                className={`date-pill-bell w-full relative py-2.5 px-1 border-0 flex flex-col items-center justify-center text-center transition-[background-color,color,opacity] duration-200 ease-out ${
                  slot.isFuture
                    ? "opacity-35 cursor-default text-zinc-400 dark:text-white/45"
                    : slot.isSelectedCenter
                      ? "bg-transparent text-zinc-950 dark:text-white cursor-pointer"
                      : slot.isToday
                        ? "bg-zinc-950/10 dark:bg-white/20 backdrop-blur-md text-zinc-950 dark:text-white hover:bg-zinc-950/15 dark:hover:bg-white/30 cursor-pointer active:scale-95"
                        : "bg-transparent hover:bg-zinc-950/5 dark:hover:bg-white/15 text-zinc-700 dark:text-white/85 cursor-pointer active:scale-95"
                }`}
              >
                <span
                  className={`text-[10px] sm:text-[11px] font-geometric font-semibold uppercase tracking-[0.08em] leading-none transition-colors duration-200 ${
                    slot.isFuture
                      ? "text-zinc-400 dark:text-white/45"
                      : slot.isSelectedCenter || slot.isToday
                        ? "text-zinc-700 dark:text-white/90"
                        : "text-zinc-500 dark:text-white/75"
                  }`}
                >
                  {slot.monthLabel}
                </span>

                <span
                  className={`text-lg sm:text-xl font-geometric tabular-nums leading-none mt-1 transition-colors duration-200 ${
                    slot.isFuture
                      ? "font-medium text-zinc-400 dark:text-white/45"
                      : slot.isSelectedCenter || slot.isToday
                        ? "font-bold text-zinc-950 dark:text-white"
                        : "font-semibold text-zinc-800 dark:text-white/95"
                  }`}
                >
                  {slot.dayLabel}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
