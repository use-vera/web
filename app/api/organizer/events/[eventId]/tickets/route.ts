import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { pageOf, rosterToTicket, type RosterTicketV2 } from "@/lib/api/v2/organizer";
import { NextRequest } from "next/server";

/**
 * Who holds tickets for the event's current date, from the door roster.
 * v2 keeps buyers' emails from organizers, so the email column is empty.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const query = request.nextUrl.searchParams;
  const search = query.get("search")?.trim().toLowerCase() ?? "";
  const status = query.get("status") ?? "all";

  try {
    const page = await fetchEventPage(eventId, query.get("date"));
    if (!page.date) {
      return ok(pageOf([], 1, query.get("limit")));
    }
    const roster = await backendData<{ tickets: RosterTicketV2[] }>(
      "get",
      `/events/${encodeURIComponent(eventId)}/dates/${page.date.id}/roster`,
    );
    const rows = roster.tickets
      .map((ticket) => rosterToTicket(page, ticket))
      .filter((ticket) => status === "all" || ticket.status === status)
      .filter(
        (ticket) =>
          !search ||
          [ticket.attendeeName, ticket.ticketCode, ticket.ticketCategoryName].some((value) =>
            value?.toLowerCase().includes(search),
          ),
      );
    return ok(pageOf(rows, query.get("page"), query.get("limit")));
  } catch (error) {
    return forwardBackendError(error);
  }
}
