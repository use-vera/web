import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

type Context = { params: Promise<{ eventId: string }> };

/** The event's stall plan. */
export async function GET(request: NextRequest, { params }: Context) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/stall-plan`);
}

export async function PUT(request: NextRequest, { params }: Context) {
  const { eventId } = await params;
  return proxy(request, "put", `/events/${encodeURIComponent(eventId)}/stall-plan`, { body: await readBody(request) });
}
