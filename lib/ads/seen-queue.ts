import { noteArrival } from "@/lib/ads/arrivals";
import { adService } from "@/lib/services/ad.service";
import type { AdFormat, SeenAd } from "@/lib/types/ads";

/*
 * Views and clicks on promoted events, sent a few at a time. Counts only: v2
 * isn't told anything else, and one that doesn't get through is let go.
 */

const SEND_AFTER_MS = 5000;
/** The same person passing the same one again this soon isn't another view. */
const SAME_VIEW_MS = 30_000;
/** v2 takes this many ads at once, and this many of each. */
const MAX_ADS = 20;
const MAX_EACH = 5;

const waiting = new Map<string, SeenAd>();
const lastViewed = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | null = null;

const send = () => {
  if (timer) clearTimeout(timer);
  timer = null;
  const seen = [...waiting.values()].slice(0, MAX_ADS);
  waiting.clear();
  if (seen.length) void adService.reportSeen(seen).catch(() => null);
};

const add = (adId: string, format: AdFormat, what: "views" | "clicks") => {
  const key = `${format}:${adId}`;
  const ad = waiting.get(key) ?? { adId, format, views: 0, clicks: 0 };
  ad[what] = Math.min(MAX_EACH, ad[what] + 1);
  waiting.set(key, ad);
};

export const countView = (adId: string, format: AdFormat) => {
  const key = `${format}:${adId}`;
  const now = Date.now();
  if (now - (lastViewed.get(key) ?? 0) < SAME_VIEW_MS) return;
  lastViewed.set(key, now);
  add(adId, format, "views");
  timer ??= setTimeout(send, SEND_AFTER_MS);
};

/** A click leaves the page, so it's sent at once. */
export const countClick = (adId: string, format: AdFormat, eventId: string) => {
  noteArrival(eventId, adId, format);
  add(adId, format, "clicks");
  send();
};
