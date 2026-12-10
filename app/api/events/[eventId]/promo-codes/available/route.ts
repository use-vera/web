import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toAvailablePromos } from "@/lib/api/v2/checkout";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { NextRequest } from "next/server";

/** The codes an event advertises, from its v2 page. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/events/[eventId]/promo-codes/available">) {
  const { eventId } = await ctx.params;

  try {
    return ok({ items: toAvailablePromos(await fetchEventPage(eventId)) });
  } catch (error) {
    return forwardBackendError(error);
  }
}
