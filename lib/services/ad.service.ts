import clientHttp from "@/lib/api/client-http";
import type { AdBooking, AdOptions, AdFormat, AdInsights, BannersApi, MyAd, PromotePayload, SeenAd } from "@/lib/types/ads";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const adService = {
  listBanners: async (): Promise<BannersApi> =>
    (await clientHttp.get<ApiEnvelope<BannersApi>>("/ads/banners")).data.data,

  /* keepalive: a click leaves the page, and the count still has to get out. */
  reportSeen: async (seen: SeenAd[]): Promise<void> => {
    await fetch("/api/ads/seen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seen }),
      keepalive: true,
    });
  },

  reportVisit: async (visit: { adId: string; format: AdFormat; visitorId: string; arrived: boolean }): Promise<void> => {
    await clientHttp.post("/ads/visits", visit);
  },

  /* --- the organizer's side --- */

  getOptions: async (from: string, days: number, eventId: string): Promise<AdOptions> =>
    (await clientHttp.get<ApiEnvelope<AdOptions>>("/organizer/ads/options", { params: { from, days, eventId } })).data.data,

  listMine: async (): Promise<MyAd[]> =>
    (await clientHttp.get<ApiEnvelope<{ items: MyAd[] }>>("/organizer/ads")).data.data.items,

  getInsights: async (adId: string): Promise<{ ad: MyAd; insights: AdInsights }> =>
    (await clientHttp.get<ApiEnvelope<{ ad: MyAd; insights: AdInsights }>>(`/organizer/ads/${adId}`)).data.data,

  promote: async (eventId: string, payload: PromotePayload): Promise<AdBooking> =>
    (await clientHttp.post<ApiEnvelope<AdBooking>>(`/organizer/events/${eventId}/ads`, payload)).data.data,

  uploadBanner: async (dataUri: string): Promise<{ url: string; uploadId: string }> => {
    const { data } = await clientHttp.post<ApiEnvelope<{ url: string; publicId: string }>>("/organizer/upload", {
      dataUri,
      purpose: "ad_banner",
    });
    return { url: data.data.url, uploadId: data.data.publicId };
  },

  replaceBanner: async (adId: string, bannerUploadId: string): Promise<void> => {
    await clientHttp.put(`/organizer/ads/${adId}/banner`, { bannerUploadId });
  },

  refund: async (adId: string): Promise<void> => {
    await clientHttp.post(`/organizer/ads/${adId}/refund`);
  },
};
