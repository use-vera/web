import type { PayWith } from "@/lib/types/payments";

export type AdFormat = "featured" | "banner";

/** A promoted event at the top of a page, least seen first (v2 GET /ads/banners). */
export interface BannerApi {
  adId: string;
  eventId: string;
  /** Twice as wide as it's tall. */
  imageUrl: string;
  eventName: string;
  startsAt: string;
  timezone: string;
  venueName: string | null;
  city: string;
}

export interface BannersApi {
  items: BannerApi[];
  rotateSeconds: number;
}

export interface SeenAd {
  adId: string;
  format: AdFormat;
  views: number;
  clicks: number;
}

/* ---- buying and running them (the organizer's side) ---- */

export interface AdOptionFormat {
  format: AdFormat;
  placesPerDay: number;
  onSale: boolean;
  /** The soonest a run can start: a new banner needs a day to be looked at. */
  firstDay: string;
  prices: { days: number; priceKobo: number }[];
  /** yoursLeft: how many more you can take that day; there's a limit each. booked: this event already has it. */
  days: { day: string; placesLeft: number; yoursLeft: number; booked?: boolean }[];
}

export interface AdOptions {
  formats: AdOptionFormat[];
  banner: { minWidth: number; minHeight: number };
  /** What the team checks a banner against. */
  guidelines: string[];
}

export type AdState =
  | "paying"
  | "in_review"
  | "refused"
  | "scheduled"
  | "live"
  | "ended"
  | "refunding"
  | "refunded";

export interface AdBooking {
  id: string;
  eventId: string;
  firstDay: string;
  days: number;
  amountKobo: number;
  status: string;
  reference: string;
  authorizationUrl: string | null;
  formats: AdFormat[];
  bannerUrl: string | null;
  /** Where the banner stands with Vera's team; null without one. */
  review: "waiting" | "approved" | "refused" | null;
  reviewNote: string;
  refundState: "due" | "sent" | null;
  refundKobo: number;
}

/** How an ad has done. */
export interface AdResults {
  /** Impressions: times it was on screen. */
  views: number;
  clicks: number;
  /** People who reached the event's page through it. */
  visits: number;
  /** By people who came through it in the week before they bought. */
  purchases: number;
  ticketsSold: number;
  salesKobo: number;
}

export interface AdInsights {
  formats: (AdResults & { format: AdFormat; spentKobo: number })[];
  days: { day: string; views: number; clicks: number; visits: number; purchases: number }[];
}

export interface MyAd extends AdBooking, AdResults {
  eventName: string;
  /** Its next date. */
  eventStartsAt: string;
  eventCity: string;
  eventImageUrl: string;
  lastDay: string;
  state: AdState;
  canRenew: boolean;
}

export interface PromotePayload {
  formats: AdFormat[];
  firstDay: string;
  days: number;
  bannerUploadId?: string;
  /** An earlier ad whose approved banner runs again. */
  renewsId?: string;
  payWith?: PayWith;
}
