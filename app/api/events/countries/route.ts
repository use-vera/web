import { proxy } from "@/lib/api/organizer-proxy";
import type { EventCountryApi } from "@/lib/types/event";
import { NextRequest } from "next/server";

/* The events page's location filter. v2 filters by city, so the cities with
   events stand in for the old country list (the page passes one back as
   "country", which the events route sends to v2 as city). */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/discover/cities", {
    auth: "none",
    adapt: ({ items }: { items: { city: string; events: number }[] }): EventCountryApi[] =>
      items.map((item) => ({ country: item.city, count: item.events })),
  });
}
