import { backend, backendData } from "@/lib/api/backend";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { pageToEvent } from "@/lib/api/v2/events";
import { toAddOnInputs, toEventInput, toPromoInput, type OrganizerAddOnV2 } from "@/lib/api/v2/organizer";
import type { EventPageV2 } from "@/lib/api/v2/types";
import type { CreateEventPayload } from "@/lib/types/organizer";

/**
 * Creates an event from the web's form: the event, then its extras and its
 * codes, which are separate calls in v2. The event exists once the first
 * call succeeds; a failing extra or code is reported with the event kept.
 */
export const createEvent = async (payload: CreateEventPayload) => {
  const page = await backendData<EventPageV2>("post", "/events", {
    body: { ...toEventInput(payload), publish: payload.status === "published" },
  });
  const eventId = page.event.id;

  if (payload.addOns?.length) {
    await backend("put", `/events/${eventId}/add-ons`, {
      body: { addOns: toAddOnInputs(payload.addOns, []) },
    });
  }
  for (const promo of payload.promoCodes ?? []) {
    await backend("post", `/events/${eventId}/promo-codes`, { body: toPromoInput(promo) });
  }
  return pageToEvent(await fetchEventPage(eventId));
};

/**
 * Edits an event: the fields sent, its extras and status. Tiers keep their
 * ids by name so sold ones stay.
 */
export const updateEvent = async (eventId: string, payload: Partial<CreateEventPayload>) => {
  const current = await fetchEventPage(eventId);
  const input = toEventInput(payload, current.tiers);
  if (Object.keys(input).length > 0) {
    await backend("patch", `/events/${eventId}`, { body: input });
  }
  if (payload.addOns) {
    const { addOns: existing } = await backendData<{ addOns: OrganizerAddOnV2[] }>("get", `/events/${eventId}/add-ons`);
    await backend("put", `/events/${eventId}/add-ons`, {
      body: { addOns: toAddOnInputs(payload.addOns, existing) },
    });
  }
  if (payload.status === "published" && current.event.status === "draft") {
    await backend("post", `/events/${eventId}/publish`);
  }
  /* Back to draft only while nobody holds a ticket; v2 refuses otherwise. */
  if (payload.status === "draft" && current.event.status === "published") {
    await backend("post", `/events/${eventId}/unpublish`);
  }
  return pageToEvent(await fetchEventPage(eventId));
};
