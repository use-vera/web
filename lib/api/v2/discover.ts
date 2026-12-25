import type { EventListQuery, PaginatedResponse, PublicEventApi } from "@/lib/types/event";
import type { CardPageV2, EventCardV2, MapPinV2 } from "@/lib/api/v2/types";
import { cardToEvent } from "@/lib/api/v2/events";

const LAGOS = "Africa/Lagos";

/* The web's time filters that v2 has a window for; the rest are all upcoming. */
const WINDOWS: Partial<Record<NonNullable<EventListQuery["filter"]>, string>> = {
  tonight: "tonight",
  weekend: "weekend",
  "this-week": "week",
};

/** "2026-12-10" for an ISO time, as the day reads in Lagos. */
const lagosDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: LAGOS,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));

/**
 * The web's list query in v2's Discover terms. v2 has no "this month" window
 * (see withinThisMonth) and no "paid only" switch (the BFF drops free events
 * from the page it gets back).
 */
export const toDiscoverParams = (query: URLSearchParams) => {
  const filter = (query.get("filter") ?? "upcoming") as NonNullable<EventListQuery["filter"]>;
  const from = query.get("from");
  const nearLat = query.get("nearLat");
  const nearLng = query.get("nearLng");
  const limit = Math.min(50, Math.max(1, Number(query.get("limit")) || 20));

  return {
    tz: LAGOS,
    when: WINDOWS[filter] ?? "all",
    on: from ? lagosDay(from) : undefined,
    category: query.get("category") || undefined,
    /* The location filter's value is a city (see /api/events/countries). */
    city: query.get("country")?.trim().slice(0, 80) || undefined,
    free: query.get("ticketType") === "free" ? true : undefined,
    lat: nearLat && nearLng ? Number(nearLat) : undefined,
    lng: nearLat && nearLng ? Number(nearLng) : undefined,
    radiusKm: nearLat && nearLng ? Number(query.get("nearRadiusKm")) || 15 : undefined,
    sort: query.get("sort") === "cheapest" ? "cheapest" : "soonest",
    cursor: query.get("cursor") || undefined,
    limit,
  };
};

/** Events around a point. Only v2's map says where each one is; its list doesn't. */
export const pinsToEventPage = (pins: MapPinV2[], limit: number): PaginatedResponse<PublicEventApi> => ({
  items: pins.map((pin) => ({
    ...cardToEvent({
      id: pin.eventId,
      status: "published",
      name: pin.name,
      imageUrl: pin.imageUrl,
      startsAt: pin.startsAt,
      endsAt: pin.endsAt,
      dateId: pin.dateId,
      repeats: false,
      timezone: LAGOS,
      venueName: null,
      address: pin.venueName ?? "",
      city: "",
      isPaid: pin.isPaid,
      priceFromKobo: pin.priceFromKobo,
      currency: pin.currency,
    }),
    latitude: pin.latitude,
    longitude: pin.longitude,
  })),
  page: 1,
  limit,
  totalItems: pins.length,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
  nextCursor: null,
});

/**
 * The part of a page that falls in this calendar month in Lagos. Pages come
 * soonest first, so the first event past the month ends the list.
 */
export const withinThisMonth = (page: CardPageV2<EventCardV2>): CardPageV2<EventCardV2> => {
  const month = lagosDay(new Date().toISOString()).slice(0, 7);
  const items = page.items.filter((card) => lagosDay(card.startsAt).slice(0, 7) <= month);
  return { ...page, items, nextCursor: items.length < page.items.length ? null : page.nextCursor };
};

/**
 * A v2 card page in the web's paginated shape. v2 pages by cursor and counts
 * nothing, so the totals are what this page shows; callers move on with
 * nextCursor.
 */
export const toEventPage = (
  page: CardPageV2<EventCardV2>,
  options: { limit: number; paidOnly?: boolean },
): PaginatedResponse<PublicEventApi> => {
  const items = page.items.filter((card) => !options.paidOnly || card.isPaid).map(cardToEvent);
  return {
    items,
    page: 1,
    limit: options.limit,
    totalItems: items.length,
    totalPages: page.nextCursor ? 2 : 1,
    hasNextPage: Boolean(page.nextCursor),
    hasPrevPage: false,
    nextCursor: page.nextCursor,
  };
};
