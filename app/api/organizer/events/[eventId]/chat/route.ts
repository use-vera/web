import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/* "Tell attendees": v2 sends it as an announcement, emailed and pushed to
   everyone holding a ticket. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { message?: string };
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/announcements`, {
    body: { message: String(body.message ?? "").trim() },
  });
}
