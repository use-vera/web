import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toDiscoverParams, toEventPage } from "@/lib/api/v2/discover";
import type { CardPageV2, EventCardV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/**
 * The public events list. A search goes to v2's search (events only, no
 * paging); everything else is Discover.
 */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const search = query.get("search")?.trim() ?? "";
  const paidOnly = query.get("ticketType") === "paid";
  const params = toDiscoverParams(query);

  try {
    if (search.length >= 2) {
      const result = await backendData<{ events: EventCardV2[] }>("get", "/search", {
        auth: "optional",
        params: { q: search.slice(0, 60), limit: 20 },
      });
      return ok(
        toEventPage({ items: result.events, nextCursor: null }, { limit: params.limit, paidOnly }),
      );
    }

    const page = await backendData<CardPageV2<EventCardV2>>("get", "/discover", {
      auth: "optional",
      params,
    });
    return ok(toEventPage(page, { limit: params.limit, paidOnly }));
  } catch (error) {
    return forwardBackendError(error);
  }
}
