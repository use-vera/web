import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchMyEvents, pageMyEvents } from "@/lib/api/v2/organizer";
import { createEvent } from "@/lib/api/v2/save-event";
import type { CreateEventPayload, MyEventsQuery } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

/** The events this person organizes, filtered and paged. */
export async function GET(request: NextRequest) {
  const query = Object.fromEntries(request.nextUrl.searchParams.entries()) as MyEventsQuery;
  try {
    return ok(pageMyEvents(await fetchMyEvents(), query));
  } catch (error) {
    return forwardBackendError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    return ok(await createEvent((await readBody(request)) as CreateEventPayload), "Event created");
  } catch (error) {
    return forwardBackendError(error);
  }
}
