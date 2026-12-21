import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** What an event can be promoted with: prices, and places left from a day. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  return proxy(request, "get", "/ads/options", {
    params: { from: query.get("from") ?? undefined, days: Number(query.get("days")) || undefined, eventId: query.get("eventId") ?? undefined },
  });
}
