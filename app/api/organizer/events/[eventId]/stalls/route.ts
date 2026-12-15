import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

type Context = { params: Promise<{ eventId: string }> };

/** Everyone at the event: invited, asking, paying, confirmed and closed. */
export async function GET(request: NextRequest, { params }: Context) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/stalls`);
}

/** Invite a vendor. */
export async function POST(request: NextRequest, { params }: Context) {
  const { eventId } = await params;
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/stalls`, { body: await readBody(request) });
}
