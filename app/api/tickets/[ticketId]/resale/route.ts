import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toKobo } from "@/lib/api/v2/events";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ ticketId: string }> };

/* Lists the holder's ticket, or changes its price. One ticket per listing in
   v2, so quantity doesn't apply; offers follow the event's own setting. */
export async function POST(request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  const body = (await readBody(request)) as { priceNaira?: number };
  return proxy(request, "put", `/tickets/${encodeURIComponent(ticketId)}/resale`, {
    body: { priceKobo: toKobo(Number(body.priceNaira) || 0) },
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  return proxy(request, "delete", `/tickets/${encodeURIComponent(ticketId)}/resale`);
}
