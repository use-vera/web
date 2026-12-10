import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { badRequest, forwardBackendError, ok } from "@/lib/api/route-helpers";
import { refusal, toCheckIn, type ScanV2 } from "@/lib/api/v2/desk";
import { isBarcode } from "@/lib/api/v2/door";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import type { TicketCheckInPayload } from "@/lib/types/organizer";
import { NextRequest, NextResponse } from "next/server";

/**
 * Checks a ticket in online, for the event's current date: a scanned barcode
 * or a typed code. Already in answers 200 with alreadyUsed; any other refusal
 * is a 409 with what the door should say.
 */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as TicketCheckInPayload;
  const scanned = String(body.code ?? "").trim();
  if (!body.eventId || !scanned) {
    return badRequest("Scan or type a ticket.");
  }

  try {
    const page = await fetchEventPage(body.eventId);
    if (!page.date) {
      return badRequest("This event has no date to check in for.", "DATE_OVER");
    }
    const scan = await backendData<ScanV2>(
      "post",
      `/events/${encodeURIComponent(body.eventId)}/dates/${page.date.id}/check-in`,
      {
        body: {
          ...(isBarcode(scanned) ? { barcode: scanned } : { code: scanned }),
          override: Boolean(body.override),
        },
      },
    );
    if (!scan.admitted && scan.reason !== "already_in") {
      return NextResponse.json(
        {
          success: false,
          message: refusal(scan),
          code: scan.reason === "away" ? "OUTSIDE_GEOFENCE" : "NOT_ADMITTED",
          details: { reason: scan.reason ?? null, distanceM: scan.distanceM ?? null },
        },
        { status: 409 },
      );
    }
    return ok(toCheckIn(body.eventId, scan), scan.admitted ? "Checked in" : "Already checked in");
  } catch (error) {
    return forwardBackendError(error);
  }
}
