import { proxy } from "@/lib/api/organizer-proxy";
import { toLookup, type DeskTicketV2 } from "@/lib/api/v2/desk";
import { NextRequest } from "next/server";

/** The extras desk: a ticket by its code and what it bought, without checking it in. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/tickets/lookup`, {
    params: { code: request.nextUrl.searchParams.get("code") ?? "" },
    adapt: ({ ticket }: { ticket: DeskTicketV2 }) => toLookup(eventId, ticket),
  });
}
