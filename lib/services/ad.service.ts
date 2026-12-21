import clientHttp from "@/lib/api/client-http";
import type { BannersApi, SeenAd } from "@/lib/types/ads";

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
};
