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
