import { backendData } from "@/lib/api/backend";
import type { EventPageV2 } from "@/lib/api/v2/types";

/** One date's event page; the next date unless one is named. */
export const fetchEventPage = (eventId: string, dateId?: string | null) =>
  backendData<EventPageV2>("get", `/events/${encodeURIComponent(eventId)}`, {
    auth: "optional",
    params: dateId ? { date: dateId } : undefined,
  });
