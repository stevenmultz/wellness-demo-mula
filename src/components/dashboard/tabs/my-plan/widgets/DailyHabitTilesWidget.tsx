"use client";

import { Check } from "lucide-react";
import type { OriginRect } from "@/components/common/SwipeableDetailPage";
import {
  HabitProgressTickGauge,
  HabitZoneTickGauge,
  type HabitTileIndicator,
  type HabitValueParts,
} from "../../checkin/HabitMetricHero";
import { FillLockIcon } from "../../sharedFillIcons";

export interface DailyHabitTileItem {
  key: string;
  title: string;
  displayLabel?: string;
  durationLabel: string;
  valueParts?: HabitValueParts;
  isDone: boolean;
  isOptional?: boolean;
  disabled: boolean;
  onOpen: (originRect?: OriginRect | null) => void;
  meter?: HabitTileIndicator;
}

function captureRect(el?: HTMLElement | null): OriginRect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

export function DailyHabitTilesWidget({
  tiles,
  isSelectedFuture,
}: {
  tiles: DailyHabitTileItem[];
  isSelectedFuture: boolean;
}) {
  const renderTile = (tile: DailyHabitTileItem) => {
    const isPending = !tile.isDone && !tile.isOptional && !isSelectedFuture;
    const labelText = tile.displayLabel ?? tile.title;

    return (
      <button
        key={tile.key}
        type="button"
        disabled={tile.disabled}
        onClick={(e) => tile.onOpen(captureRect(e.currentTarget))}
        aria-label={labelText}
        className={`group relative w-full h-full min-h-[84px] glass-widget glass-widget-info home-widget-pad flex flex-col justify-between gap-2.5 text-left cursor-pointer disabled:cursor-default ${
          isSelectedFuture ? "opacity-65" : ""
        }`}
      >
        {isPending && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-3 h-3 bg-[var(--semantic-red-dot)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
          />
        )}

        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="home-widget-label truncate">{labelText}</span>
          {isSelectedFuture ? (
            <FillLockIcon className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
          ) : !tile.meter && tile.isDone ? (
            <span
              aria-label="Completed"
              className="semantic-badge-box w-4 h-4 bg-[var(--semantic-green)] text-white flex items-center justify-center shrink-0"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          ) : null}
        </div>

        <div
          className={
            tile.meter?.mode === "zone" && !isSelectedFuture
              ? "flex items-end justify-between gap-4 min-w-0"
              : "min-w-0"
          }
        >
          <div className={`min-w-0 transition-opacity ${isPending ? "opacity-55" : "opacity-100"}`}>
            {tile.valueParts ? (
              <div className="flex items-baseline gap-1 flex-wrap leading-none">
                <span className="inline-flex items-baseline gap-0.5">
                  <span className="home-widget-value">{tile.valueParts.num}</span>
                  {tile.valueParts.unit && (
                    <span className="home-widget-unit">{tile.valueParts.unit}</span>
                  )}
                </span>
                {tile.valueParts.num2 !== undefined && (
                  <span className="inline-flex items-baseline gap-0.5">
                    <span className="home-widget-value">{tile.valueParts.num2}</span>
                    {tile.valueParts.unit2 && (
                      <span className="home-widget-unit">{tile.valueParts.unit2}</span>
                    )}
                  </span>
                )}
              </div>
            ) : (
              <span className="block home-widget-value truncate">
                {tile.durationLabel}
              </span>
            )}
          </div>

          {tile.meter?.mode === "zone" && !isSelectedFuture && (
            <HabitZoneTickGauge
              zone={tile.meter.zone}
              needlePos={tile.meter.needlePos}
              tone={tile.meter.tone}
            />
          )}
        </div>

        {tile.meter?.mode === "progress" && !isSelectedFuture ? (
          <div className="pt-0.5">
            <HabitProgressTickGauge pct={tile.meter.pct} tone={tile.meter.tone} />
          </div>
        ) : null}
      </button>
    );
  };

  const calorieTile = tiles.find((t) => t.title.toUpperCase() === "CALORIE");
  const waterTile = tiles.find((t) => t.title.toUpperCase() === "WATER");
  const stepsTile = tiles.find((t) => t.key === "core-daily-steps");
  const sleepTile = tiles.find((t) => t.title.toUpperCase() === "SLEEP");
  const placedKeys = new Set(
    [calorieTile, waterTile, stepsTile, sleepTile].filter(Boolean).map((t) => t!.key)
  );
  const otherTiles = tiles.filter((t) => !placedKeys.has(t.key));

  return (
    <div className="w-full home-stack">
      {calorieTile && (
        <div className="w-full">
          {renderTile({ ...calorieTile, displayLabel: "CALORIES" })}
        </div>
      )}

      {(waterTile || stepsTile) && (
        <div className="w-full home-grid-2">
          {waterTile && renderTile(waterTile)}
          {stepsTile && renderTile(stepsTile)}
        </div>
      )}

      {sleepTile && <div className="w-full">{renderTile(sleepTile)}</div>}

      {otherTiles.length > 0 && (
        <ol className="w-full home-grid-2">
          {otherTiles.map((tile) => (
            <li key={tile.key} className="w-full">
              {renderTile(tile)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
