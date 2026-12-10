import { backendData, getUsableSession } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { cardToEvent } from "@/lib/api/v2/events";
import type { CardPageV2, EventCardV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/**
 * Featured events. v2 only serves paid placement inside a signed-in Home, so
 * a signed-out visitor sees this week's soonest events instead.
 */
export async function GET(request: NextRequest) {
  const limit = Math.min(20, Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 6));

  try {
    if (await getUsableSession()) {
      const home = await backendData<{ featured: EventCardV2[] }>("get", "/home", {
        params: { tz: "Africa/Lagos" },
      });
      if (home.featured.length > 0) {
        return ok(home.featured.slice(0, limit).map(cardToEvent));
      }
    }

    const page = await backendData<CardPageV2<EventCardV2>>("get", "/discover", {
      auth: "optional",
      params: { tz: "Africa/Lagos", when: "week", limit },
    });
    return ok(page.items.map(cardToEvent));
  } catch (error) {
    return forwardBackendError(error);
  }
}
