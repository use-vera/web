import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { sinceFor, toRoster, type RosterV2 } from "@/lib/api/v2/door";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { NextRequest, NextResponse } from "next/server";

/** The current date's tickets for the offline door, hashed (see lib/api/v2/door.ts). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const since = request.nextUrl.searchParams.get("since");

  try {
    const page = await fetchEventPage(eventId);
    if (!page.date) {
      return NextResponse.json(
        { success: false, message: "This event has no date to check in for.", code: "DATE_OVER", details: null },
        { status: 409 },
      );
    }
    const roster = await backendData<RosterV2>(
      "get",
      `/events/${encodeURIComponent(eventId)}/dates/${page.date.id}/roster`,
      { params: { since: sinceFor(since) } },
    );
    return ok(toRoster(roster, Boolean(since) && !roster.full));
  } catch (error) {
    return forwardBackendError(error);
  }
}
