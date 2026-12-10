import { backendData } from "@/lib/api/backend";
import { toPublicPage } from "@/lib/api/v2/pages";
import type { MarketListingV2, PublicPageV2 } from "@/lib/api/v2/types";

/**
 * A published event page by any address it has had, with the resale count its
 * resale block shows. Used by the /[slug] page and its BFF route.
 */
export const fetchPublicPage = async (slug: string, dateId?: string | null) => {
  const page = await backendData<PublicPageV2>("get", `/pages/${encodeURIComponent(slug)}`, {
    auth: "optional",
    params: dateId ? { date: dateId } : undefined,
  });
  const market = page.event.event.resale.enabled
    ? await backendData<{ items: MarketListingV2[] }>(
        "get",
        `/events/${encodeURIComponent(page.event.event.id)}/resale`,
        { auth: "none", params: page.event.date ? { date: page.event.date.id } : undefined },
      )
        .then((result) => result.items)
        .catch(() => [])
    : [];
  return toPublicPage(page, market);
};
