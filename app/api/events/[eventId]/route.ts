import { proxy } from "@/lib/api/organizer-proxy";
import { pageToDetails } from "@/lib/api/v2/events";
import type { EventPageV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/events/[eventId]">) {
  const { eventId } = await ctx.params;
  const date = request.nextUrl.searchParams.get("date");

  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}`, {
    auth: "optional",
    params: date ? { date } : undefined,
    adapt: pageToDetails as (page: EventPageV2) => unknown,
  });
}
