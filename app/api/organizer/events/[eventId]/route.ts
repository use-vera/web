import { backend } from "@/lib/api/backend";
import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { pageToDetails } from "@/lib/api/v2/events";
import { updateEvent } from "@/lib/api/v2/save-event";
import type { EventPageV2 } from "@/lib/api/v2/types";
import type { CreateEventPayload } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ eventId: string }> };

/** The organizer's view of the event (v2 adds tier sales and fees for them). */
export async function GET(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}`, {
    adapt: pageToDetails as (page: EventPageV2) => unknown,
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  const body = (await readBody(request)) as Partial<CreateEventPayload>;

  try {
    return ok(await updateEvent(eventId, body), "Event updated");
  } catch (error) {
    return forwardBackendError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  try {
    await backend("delete", `/events/${encodeURIComponent(eventId)}`);
    return ok({ deleted: true }, "Event deleted");
  } catch (error) {
    return forwardBackendError(error);
  }
}
