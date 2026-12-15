import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/* A vendor asking for a stall. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  return proxy(
    request,
    "post",
    `/events/${encodeURIComponent(eventId)}/stall-requests`,
    { body: await readBody(request) },
  );
}
