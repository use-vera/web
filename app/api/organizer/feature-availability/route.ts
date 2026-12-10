import { proxy } from "@/lib/api/organizer-proxy";
import { toAvailability, type FeaturedAvailabilityV2 } from "@/lib/api/v2/featured";
import { NextRequest } from "next/server";

/** Places left on each featured day, and the price per day. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const days = Math.min(30, Math.max(1, Number(query.get("days")) || 1));
  return proxy(request, "get", "/featured/availability", {
    params: { from: query.get("startDate") ?? undefined, days },
    adapt: (result: FeaturedAvailabilityV2) => toAvailability(result, days),
  });
}
