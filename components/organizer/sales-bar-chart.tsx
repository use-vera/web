"use client";

import { type SeriesPoint } from "@/lib/organizer-series";
import { cn } from "@/lib/utils";
import { useState } from "react";

/**
 * One series, one hue. Bars are never recoloured by rank, so the tallest bar
 * looks like every other bar and the peak is called out with a direct label
 * instead. Values sit in text tokens, not the series colour.
 */
export const SalesBarChart = ({
  points,
  height = 170,
  labelEvery = 1,
  noun = ["ticket", "tickets"],
  emptyText = "No sales in this window yet.",
}: {
  points: SeriesPoint[];
  height?: number;
  labelEvery?: number;
  /** What a bar counts, one and many. */
  noun?: [string, string];
  emptyText?: string;
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const max = Math.max(1, ...points.map((point) => point.value));
  const peakKey = points.reduce(
    (best, point) => (point.value > (best?.value ?? -1) ? point : best),
    null as SeriesPoint | null,
  )?.key;
  const total = points.reduce((sum, point) => sum + point.value, 0);

  if (total === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-[20px] bg-secondary text-sm font-semibold text-muted-foreground"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div className="pt-5">
      <div className="relative flex items-end gap-1 sm:gap-1.5" style={{ height }}>
        {points.map((point) => {
          const isActive = activeKey === point.key;
          const isPeak = point.key === peakKey && point.value > 0;

          return (
            <div
              key={point.key}
              className="group relative flex h-full flex-1 flex-col justify-end"
              onMouseEnter={() => setActiveKey(point.key)}
              onMouseLeave={() => setActiveKey(null)}
            >
              {isActive ? (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-2xl bg-foreground px-3 py-2 text-background"
                >
                  <div className="text-xs font-semibold tabular-nums">
                    {point.value.toLocaleString("en-NG")} {point.value === 1 ? noun[0] : noun[1]}
                  </div>
                  <div className="text-[11px] opacity-70">{point.fullLabel}</div>
                </div>
              ) : null}

              {isPeak && !isActive ? (
                /* Over the bar, not above it in the column, where it would push the tallest bar down. */
                <span
                  className="absolute inset-x-0 mb-1 text-center text-[11px] font-semibold text-muted-foreground tabular-nums"
                  style={{ bottom: `${(point.value / max) * 100}%` }}
                >
                  {point.value.toLocaleString("en-NG")}
                </span>
              ) : null}

              <button
                type="button"
                aria-label={`${point.fullLabel}: ${point.value} ${noun[1]}`}
                onFocus={() => setActiveKey(point.key)}
                onBlur={() => setActiveKey(null)}
                className={cn(
                  "w-full cursor-default rounded-[6px] bg-primary transition-opacity focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isActive ? "bg-foreground" : "",
                )}
                style={{
                  height: `${Math.max(2, (point.value / max) * 100)}%`,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 flex gap-1 pt-1 sm:gap-1.5">
        {points.map((point, index) => (
          <span
            key={point.key}
            className="flex-1 text-center text-[11px] font-medium text-muted-foreground"
          >
            {index % labelEvery === 0 ? point.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
};
