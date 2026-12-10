import { proxy } from "@/lib/api/organizer-proxy";
import type { AddOnFulfilmentItem } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

interface FulfilmentV2 {
  addOnId: string;
  variantId: string;
  name: string;
  variant: string;
  redemption: string;
  sold: number;
  collected: number;
  outstanding: number;
}

/** Each extra's sold, collected and still to collect, across the event. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const redemption = request.nextUrl.searchParams.get("redemption");
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/add-ons/fulfilment`, {
    adapt: ({ items }: { items: FulfilmentV2[] }) => ({
      items: items
        .filter((item) => !redemption || item.redemption === redemption)
        .map(
          (item): AddOnFulfilmentItem => ({
            addOnId: item.addOnId,
            name: item.name,
            variantName: item.variant,
            sold: item.sold,
            collected: item.collected,
            outstanding: item.outstanding,
          }),
        ),
    }),
  });
}
