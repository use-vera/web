import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Lets go of an unpaid order's tickets. The id is the order's, as with verify. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: orderId } = await params;
  return proxy(request, "post", `/orders/${encodeURIComponent(orderId)}/cancel`);
}
