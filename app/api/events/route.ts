import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { pinsToEventPage, toDiscoverParams, toEventPage, withinThisMonth } from "@/lib/api/v2/discover";
import type { CardPageV2, EventCardV2, MapPinV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/**
 * The public events list. A search goes to v2's search (events only, no
 * paging), events around a point to Discover's map, and everything else is
 * Discover's list.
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

    if (params.lat !== undefined) {
      const { pins } = await backendData<{ pins: MapPinV2[] }>("get", "/discover/map", {
        auth: "optional",
        params,
      });
      return ok(pinsToEventPage(pins, params.limit));
    }

    const page = await backendData<CardPageV2<EventCardV2>>("get", "/discover", {
      auth: "optional",
      params,
    });
    const shown = query.get("filter") === "this-month" ? withinThisMonth(page) : page;
    return ok(toEventPage(shown, { limit: params.limit, paidOnly }));
  } catch (error) {
    return forwardBackendError(error);
  }
}
