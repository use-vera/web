"use client";

import Button from "@/components/ui/button";
import { addDays, adDayLabel } from "@/lib/ad-days";
import type { AdFormat, AdOptionFormat } from "@/lib/types/ads";
import { cn } from "@/lib/utils";
import { useState } from "react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FIRST_WEEKS = 4;

const dateOf = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * The places left on each day, as they are now. Picking a day starts the run
 * there; the days it covers are filled in. With two formats, a day shows
 * whichever has fewer left.
 */
const SlotCalendar = ({
  options,
  formats,
  start,
  days,
  earliest,
  latest,
  onPick,
}: {
  options: AdOptionFormat[];
  formats: AdFormat[];
  start: string;
  days: number;
  earliest: string;
  /** The event's last day, when it has one. */
  latest?: string;
  onPick: (day: string) => void;
}) => {
  const [all, setAll] = useState(false);
  const chosen = options.filter((option) => formats.includes(option.format));
  const calendar = chosen[0]?.days.map((day) => day.day) ?? [];
  if (!calendar.length) return null;

  const lead = (dateOf(calendar[0]).getUTCDay() + 6) % 7;
  const shown = all ? calendar : calendar.slice(0, FIRST_WEEKS * 7 - lead);
  const lastDay = addDays(start, days - 1);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Pick the first day">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden="true" className="pb-0.5 text-center text-xs font-semibold text-muted-foreground">
            {weekday}
          </span>
        ))}
        {shown.map((day, index) => {
          const places = chosen.map((option) => option.days.find((item) => item.day === day));
          const left = Math.min(...places.map((place) => place?.placesLeft ?? 0));
          const yours = Math.min(...places.map((place) => place?.yoursLeft ?? 0));
          const booked = places.some((place) => place?.booked);
          const full = booked || left <= 0 || yours <= 0;
          const outside = day < earliest || Boolean(latest && day > latest);
          const inRun = day >= start && day <= lastDay;
          const date = dateOf(day);
          const status = booked ? "Booked" : left <= 0 ? "Full" : yours <= 0 ? "Your limit" : `${left} left`;
          return (
            <button
              key={day}
              type="button"
              disabled={outside || full}
              aria-pressed={day === start}
              aria-label={`${adDayLabel(day)}, ${outside && !booked ? "not available" : status}`}
              onClick={() => onPick(day)}
              style={index === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={cn(
                "flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[14px] border-[1.5px] px-0.5 text-center transition-colors disabled:cursor-not-allowed",
                inRun
                  ? full
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-foreground bg-foreground text-background"
                  : booked
                    ? "border-transparent bg-accent text-accent-foreground"
                    : full || outside
                    ? "border-transparent bg-secondary/60 text-muted-foreground"
                    : "border-border hover:border-foreground",
              )}
            >
              <span className="text-[15px] leading-tight font-bold tabular-nums">
                {date.getUTCDate()}
                {index === 0 || date.getUTCDate() === 1
                  ? ` ${date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}`
                  : ""}
              </span>
              {outside && !booked ? null : (
                <span className={cn("text-[11px] leading-tight font-semibold tabular-nums", !inRun && !booked && "text-muted-foreground")}>
                  {status}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {!all && calendar.length > shown.length && (!latest || latest > shown[shown.length - 1]) ? (
        <Button size="sm" variant="line" className="self-start" onClick={() => setAll(true)}>
          Show later days
        </Button>
      ) : null}
      <p className="text-[13px] text-muted-foreground">
        {chosen.map((option) => `${option.placesPerDay} ${option.format === "banner" ? "banner" : "featured"} places a day`).join(", ")}. One
        organizer can hold two of each, for different events. Updates as places go.
      </p>
    </div>
  );
};

export default SlotCalendar;
