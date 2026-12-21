import { adService } from "@/lib/services/ad.service";
import type { AdFormat } from "@/lib/types/ads";

/*
 * Which event someone is opening through an ad, kept in the browser until its
 * page loads: that's the visit. It stays a week, so signing in to buy later
 * still tells v2 whose visit it was. Not in the address, where a shared link
 * would pass for the ad.
 */

const ARRIVALS_KEY = "vera:ad-arrivals";
const VISITOR_KEY = "vera:visitor";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

interface Arrival {
  adId: string;
  format: AdFormat;
  at: number;
  /** Who it was last reported as: null not yet, "" signed out, or their id. */
  reportedAs: string | null;
}

const readArrivals = (): Record<string, Arrival> => {
  try {
    const all = JSON.parse(localStorage.getItem(ARRIVALS_KEY) ?? "{}") as Record<string, Arrival>;
    return Object.fromEntries(Object.entries(all).filter(([, arrival]) => Date.now() - arrival.at < KEEP_MS));
  } catch {
    return {};
  }
};

const keep = (eventId: string, arrival: Arrival) => {
  try {
    localStorage.setItem(ARRIVALS_KEY, JSON.stringify({ ...readArrivals(), [eventId]: arrival }));
  } catch {
    /* Private windows can refuse storage: the visit just isn't counted. */
  }
};

/* randomUUID isn't there on plain http, which is how a phone on the same Wi-Fi opens a dev build. */
const newId = () => {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const hex = [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`;
};

const visitorId = () => {
  const known = localStorage.getItem(VISITOR_KEY);
  if (known) return known;
  const made = newId();
  localStorage.setItem(VISITOR_KEY, made);
  return made;
};

export const noteArrival = (eventId: string, adId: string, format: AdFormat) =>
  keep(eventId, { adId, format, at: Date.now(), reportedAs: null });

const sending = new Set<string>();

/** Reports the visit once the page is up, and again if they sign in on it. */
export const reportVisit = async (eventId: string, userId: string) => {
  const arrival = readArrivals()[eventId];
  if (!arrival || arrival.reportedAs === userId || (arrival.reportedAs && !userId)) return;
  const key = `${eventId}:${arrival.at}:${userId}`;
  if (sending.has(key)) return;
  sending.add(key);
  try {
    await adService.reportVisit({
      adId: arrival.adId,
      format: arrival.format,
      visitorId: visitorId(),
      arrived: arrival.reportedAs === null,
    });
    keep(eventId, { ...arrival, reportedAs: userId });
  } catch {
    /* Counted if they open it again. */
  } finally {
    sending.delete(key);
  }
};
