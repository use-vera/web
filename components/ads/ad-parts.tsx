import { POSTER_TONES, type PosterTone } from "@/components/vera/event-poster";
import type { AdFormat, AdResults, AdState, MyAd } from "@/lib/types/ads";
import { cn } from "@/lib/utils";

/* What the promotions list and one promotion's page both say. */

const STATES: Record<AdState, { label: string; tone?: PosterTone }> = {
  paying: { label: "Not paid yet", tone: "yellow" },
  in_review: { label: "Being checked", tone: "yellow" },
  refused: { label: "Needs a new picture", tone: "pink" },
  scheduled: { label: "Scheduled", tone: "blue" },
  live: { label: "Live", tone: "green" },
  ended: { label: "Ended" },
  refunding: { label: "Refund on its way" },
  refunded: { label: "Refunded" },
};

export const AdStatePill = ({ state }: { state: AdState }) => {
  const { label, tone } = STATES[state];
  return (
    <span
      className={cn(
        "flex h-8 w-fit items-center rounded-full px-3.5 text-[13px] font-bold whitespace-nowrap",
        !tone && "border-[1.5px] border-border text-muted-foreground",
      )}
      style={tone ? { backgroundColor: POSTER_TONES[tone].bg, color: POSTER_TONES[tone].fg } : undefined}
    >
      {label}
    </span>
  );
};

export const formatName = (format: AdFormat) => (format === "banner" ? "Banner" : "Featured");

export const formatsLabel = (ad: MyAd) => (ad.formats.length > 1 ? "Banner and featured" : formatName(ad.formats[0]));

export const count = (value: number) => value.toLocaleString("en-NG");

/** "3.0%", of one thing out of another. */
export const rate = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%");

/** The five numbers every ad is judged by, in the order people move through them. */
export const adMetrics = (results: AdResults) => [
  { label: "Impressions", value: count(results.views), meaning: "Times it was on screen" },
  { label: "Clicks", value: count(results.clicks), meaning: "Times it was opened" },
  { label: "Click-through rate", value: rate(results.clicks, results.views), meaning: "Impressions that became clicks" },
  { label: "Event page visits", value: count(results.visits), meaning: "People who reached your event" },
  { label: "Ticket purchases", value: count(results.purchases), meaning: "Orders from those people" },
];
