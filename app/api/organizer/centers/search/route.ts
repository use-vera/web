import { proxy } from "@/lib/api/organizer-proxy";
import type { EventCenterSuggestion } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

interface VenueV2 {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  verified: boolean;
  eventsHeld: number;
}

/**
 * Places other events have used. v2 links an event to its venue by name, so
 * the name is what the form carries as the venue's id; saving sends it as
 * venueName (see toEventInput).
 */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const text = query.get("query")?.trim() ?? "";
  if (text.length < 2) {
    return Response.json({ success: true, message: "", data: { items: [] } });
  }
  return proxy(request, "get", "/venues/search", {
    params: {
      q: text.slice(0, 80),
      lat: query.get("latitude") ?? undefined,
      lng: query.get("longitude") ?? undefined,
    },
    adapt: ({ items }: { items: VenueV2[] }) => ({
      items: items.slice(0, Number(query.get("limit")) || 6).map(
        (venue): EventCenterSuggestion => ({
          _id: venue.name,
          name: venue.name,
          latitude: venue.latitude,
          longitude: venue.longitude,
          verified: venue.verified,
          usageCount: venue.eventsHeld,
          successfulEventsCount: venue.eventsHeld,
        }),
      ),
    }),
  });
}
