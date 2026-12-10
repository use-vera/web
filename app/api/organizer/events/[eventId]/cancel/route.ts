import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { pageToEvent, toNaira } from "@/lib/api/v2/events";
import type { CancelEventResponse } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

/** Calls the event off: every date to come, with refunds for paid orders and an email to holders. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { reason?: string };

  try {
    const result = await backendData<{ tickets: number; refundKobo: number }>(
      "post",
      `/events/${encodeURIComponent(eventId)}/cancel`,
      { body: { reason: (body.reason ?? "").slice(0, 300) } },
    );
    const response: CancelEventResponse = {
      event: pageToEvent(await fetchEventPage(eventId)),
      affectedTicketCount: result.tickets,
      totalRefundNaira: toNaira(result.refundKobo),
    };
    return ok(response, "Event cancelled");
  } catch (error) {
    return forwardBackendError(error);
  }
}
