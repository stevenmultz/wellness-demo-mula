"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { MetricRating } from "@/wellness/utils/wellness-metrics";
import { HeaderBackButton, getModalPortalRoot } from "../../shared";

export type MetricDetailKey =
  | "weight"
  | "steps"
  | "calories"
  | "water"
  | "training"
  | "sleep"
  | "macros";

export interface MetricDetailHistoryItem {
  key: string;
  dateLabel: string;
  valueLabel: string;
  subLabel: string;
  rating?: MetricRating;
}

export interface MetricDetailViewData {
  title: string;
  icon: ReactNode;
  headline: string;
  rating?: MetricRating;
  formula: string;
  criteria: string;
  history: MetricDetailHistoryItem[];
}

function MetricStatusPill({ rating }: { rating?: MetricRating }) {
  if (!rating) return null;
  const cls =
    rating === "good"
      ? "bg-[var(--semantic-green)] text-white"
      : rating === "avg"
        ? "bg-[var(--semantic-yellow)] text-white"
        : "bg-[var(--semantic-red)] text-white";
  return (
    <span
      className={`semantic-badge-box px-2 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase ${cls}`}
    >
      {rating}
    </span>
  );
}

export function MetricDetailModal({
  detailViewData,
  isId,
  onClose,
}: {
  detailViewData: MetricDetailViewData;
  isId: boolean;
  onClose: () => void;
}) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={detailViewData.title}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "calc(2rem + env(safe-area-inset-bottom))",
      }}
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 animate-in fade-in duration-150"
    >
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-4 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <HeaderBackButton onClick={onClose} />
          <MetricStatusPill rating={detailViewData.rating} />
        </div>

        {/* Current Metric Summary */}
        <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-5 space-y-2 border border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            <span className="text-zinc-900 dark:text-white flex items-center">
              {detailViewData.icon}
            </span>
            <span>{detailViewData.title}</span>
          </div>
          <p className="text-3xl sm:text-4xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white tabular-nums">
            {detailViewData.headline}
          </p>
        </div>

        {/* Calculation Info & Rating Thresholds */}
        <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-5 space-y-3 border border-zinc-200/50 dark:border-white/10">
          <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-900 dark:text-white">
            {isId ? "Informasi Perhitungan" : "Calculation & Criteria"}
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {detailViewData.formula}
          </p>
          <div className="rounded-xl bg-white/80 dark:bg-white/[0.05] px-3.5 py-2.5 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {detailViewData.criteria}
          </div>
        </div>

        {/* Recorded History List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-900 dark:text-white">
              {isId ? "Riwayat (History)" : "History"}
            </h3>
            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              {detailViewData.history.length}{" "}
              {isId ? "catatan" : detailViewData.history.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          {detailViewData.history.length === 0 ? (
            <div className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Belum ada riwayat yang tercatat untuk metrik ini."
                : "No recorded history yet for this metric."}
            </div>
          ) : (
            <div className="space-y-2">
              {detailViewData.history.map((item) => (
                <div
                  key={item.key}
                  className="rounded-2xl bg-[#ececea] dark:bg-white/[0.04] px-4 py-3 border border-zinc-200/50 dark:border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-mono font-medium text-zinc-900 dark:text-white">
                      {item.dateLabel}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {item.subLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs sm:text-sm font-geometric font-semibold text-zinc-950 dark:text-white tabular-nums">
                      {item.valueLabel}
                    </span>
                    <MetricStatusPill rating={item.rating} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    getModalPortalRoot()
  );
}
