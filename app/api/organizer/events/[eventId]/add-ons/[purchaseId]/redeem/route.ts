import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toTicketAddOn, type DoorAddOnV2 } from "@/lib/api/v2/desk";
import { parseAddOnPurchaseId } from "@/lib/api/v2/tickets";
import { NextRequest } from "next/server";

/** Hands over extras. purchaseId is "<order>:<variant>:<ticket>" from the lookup. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string; purchaseId: string }> },
) {
  const { eventId, purchaseId } = await params;
  const { orderId, variantId, ticketId } = parseAddOnPurchaseId(decodeURIComponent(purchaseId));
  const body = (await readBody(request)) as { quantity?: number };
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/add-ons/redeem`, {
    body: { orderId, variantId, quantity: Math.max(1, Math.round(Number(body.quantity) || 1)) },
    adapt: ({ addOn }: { addOn: DoorAddOnV2 }) => toTicketAddOn(ticketId, addOn),
  });
}
