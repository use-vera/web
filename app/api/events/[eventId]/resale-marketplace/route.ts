import { proxy } from "@/lib/api/organizer-proxy";
import { onePage } from "@/lib/api/v2/paginate";
import { listingToTicket } from "@/lib/api/v2/resale";
import type { MarketListingV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/* Up to 100 listings, cheapest first, in one page. Signed in, each carries
   the viewer's own offer, and a ticket set aside for them. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/resale`, {
    auth: "optional",
    adapt: ({ items }: { items: MarketListingV2[] }) =>
      onePage(items.map((listing) => listingToTicket(eventId, listing))),
  });
}
