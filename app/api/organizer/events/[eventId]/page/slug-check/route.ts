import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Whether an address is free; v2 answers slug (tidied), available and reason. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/page/slug`, {
    params: { slug: request.nextUrl.searchParams.get("slug") ?? "" },
  });
}
