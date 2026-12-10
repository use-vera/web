import { backendData } from "@/lib/api/backend";
import { cardToEvent, toKobo, toNaira } from "@/lib/api/v2/events";
import type { EventCardV2, EventPageV2, EventTierV2 } from "@/lib/api/v2/types";
import type { PaginatedResponse, PublicEventApi } from "@/lib/types/event";
import type {
  CreateEventPayload,
  EventAddOnPayload,
  EventPromoCodeApi,
  EventPromoCodePayload,
  EventTicketApi,
  MyEventsQuery,
} from "@/lib/types/organizer";

/*
 * The organizer dashboard on v2. The web's forms and tables keep their v1
 * shapes; these turn them into v2's event, extras, promo-code, sales and
 * door calls, and back. Naira on the web, kobo in v2.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ---- the events list ---- */

export interface HostingCardV2 extends EventCardV2 {
  role: "organizer" | "staff";
  sold?: number;
  capacity?: number;
}

/* Someone's own events fit in a few pages; the list reads them all so it can
   filter by status and search, which v2's hosting list doesn't. */
const MAX_HOSTED = 400;

const fetchHosting = async (when: "upcoming" | "past") => {
  const cards: HostingCardV2[] = [];
  let cursor: string | undefined;
  do {
    const page = await backendData<{ items: HostingCardV2[]; nextCursor: string | null }>(
      "get",
      "/me/hosting",
      { params: { when, limit: 50, cursor } },
    );
    cards.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor && cards.length < MAX_HOSTED);
  return cards;
};

/** The events this person organizes (not the ones they only staff), upcoming first. */
export const fetchMyEvents = async () => {
  const [upcoming, past] = await Promise.all([fetchHosting("upcoming"), fetchHosting("past")]);
  return [...upcoming, ...past].filter((card) => card.role === "organizer");
};

export const hostingToEvent = (card: HostingCardV2): PublicEventApi => ({
  ...cardToEvent(card),
  expectedTickets: card.capacity ?? 0,
  soldTickets: card.sold ?? 0,
  remainingTickets: Math.max(0, (card.capacity ?? 0) - (card.sold ?? 0)),
});

export const pageMyEvents = (
  cards: HostingCardV2[],
  query: MyEventsQuery,
): PaginatedResponse<PublicEventApi> => {
  const search = query.search?.trim().toLowerCase() ?? "";
  const status = query.status ?? "all";
  const filtered = cards
    .map(hostingToEvent)
    .filter((event) => status === "all" || event.status === status)
    .filter((event) => !search || event.name.toLowerCase().includes(search));
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const page = Math.min(totalPages, Math.max(1, Number(query.page) || 1));
  return {
    items: filtered.slice((page - 1) * limit, page * limit),
    page,
    limit,
    totalItems: filtered.length,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

/* ---- creating and editing ---- */

/** "YYYY-MM-DD" in Lagos for an ISO time: the day a series runs until. */
const lagosDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );

const toRecurrence = (rule: CreateEventPayload["recurrence"]) => {
  if (!rule || rule.type === "none") return { kind: "none" };
  const until = rule.endsOn ? lagosDay(rule.endsOn) : undefined;
  const interval = Math.min(12, Math.max(1, rule.interval ?? 1));
  switch (rule.type) {
    case "weekly":
      return { kind: "weekly", interval, days: rule.daysOfWeek?.length ? rule.daysOfWeek : undefined, until };
    case "monthly-day":
      return { kind: "monthly_day", interval, dayOfMonth: rule.dayOfMonth, until };
    default:
      return { kind: "monthly_weekday", interval, until };
  }
};

/**
 * The web's tiers as v2's. A tier keeps its id by name, so editing never
 * drops one that has sold. A form without tiers (base price) sends one.
 */
const toTiers = (payload: Partial<CreateEventPayload>, existing: EventTierV2[]) => {
  const named =
    payload.ticketCategories && payload.ticketCategories.length > 0
      ? payload.ticketCategories
      : [
          {
            name: "General admission",
            quantity: payload.expectedTickets ?? 1,
            priceNaira: payload.ticketPriceNaira ?? 0,
            availableFrom: payload.sales?.startsAt ?? null,
            availableUntil: null,
          },
        ];
  return named.map((tier) => {
    const kept = existing.find((candidate) => !candidate.presale && candidate.name.toLowerCase() === tier.name.trim().toLowerCase());
    return {
      ...(kept ? { id: kept.id } : {}),
      name: tier.name.trim(),
      description: tier.description?.trim() || undefined,
      priceKobo: payload.isPaid === false ? 0 : toKobo(tier.priceNaira ?? 0),
      quantity: Math.max(1, Math.round(tier.quantity)),
      availableFrom: tier.availableFrom || undefined,
      availableUntil: tier.availableUntil || undefined,
    };
  });
};

/** The event fields of a create or edit, in v2's EventInput. Only what was sent. */
export const toEventInput = (payload: Partial<CreateEventPayload>, existingTiers: EventTierV2[] = []) => {
  const input: Record<string, unknown> = {};
  if (payload.name !== undefined) input.name = payload.name;
  if (payload.description !== undefined) input.description = payload.description;
  if (payload.imageUrl !== undefined) input.imageUrl = payload.imageUrl;
  if (payload.address !== undefined) input.address = payload.address;
  /* The venue picker carries a venue's name as its id (v2 links venues by name). */
  if (payload.eventCenterId !== undefined && !UUID.test(payload.eventCenterId)) {
    input.venueName = payload.eventCenterId.slice(0, 300);
  }
  if (payload.state !== undefined) input.city = payload.state;
  if (payload.latitude !== undefined) input.latitude = payload.latitude;
  if (payload.longitude !== undefined) input.longitude = payload.longitude;
  if (payload.geofenceRadiusMeters !== undefined) input.geofenceRadiusM = Math.round(payload.geofenceRadiusMeters);
  if (payload.startsAt !== undefined) input.startsAt = payload.startsAt;
  if (payload.endsAt !== undefined) input.endsAt = payload.endsAt;
  if (payload.timezone !== undefined) input.timezone = payload.timezone;
  if (payload.categoryIds !== undefined) input.categories = payload.categoryIds;
  if (payload.feeMode !== undefined) input.feeMode = payload.feeMode === "passed_to_attendee" ? "passed_on" : "absorbed";
  if (payload.recurrence !== undefined) input.recurrence = toRecurrence(payload.recurrence);
  if (payload.resale !== undefined) {
    input.resale = {
      enabled: payload.resale.enabled,
      allowBids: payload.resale.allowBids,
      maxMarkupPct: Math.min(100, Math.max(0, Math.round(payload.resale.maxMarkupPercent))),
      bidWindowHours: Math.min(72, Math.max(1, Math.round(payload.resale.bidWindowHours))),
    };
  }
  if (payload.ticketCategories !== undefined || payload.ticketPriceNaira !== undefined || payload.expectedTickets !== undefined) {
    input.tiers = toTiers(payload, existingTiers);
  }
  return input;
};

export interface OrganizerAddOnV2 {
  id: string;
  name: string;
  description: string;
  priceKobo: number;
  redemption: "door" | "desk" | "none";
  location: string;
  maxPerTicket: number;
  transfersOnResale: boolean;
  active: boolean;
  variants: { id: string; name: string; stock: number }[];
}

/** The form's extras as v2's, keeping ids by name so sold stock isn't lost. */
export const toAddOnInputs = (addOns: EventAddOnPayload[], existing: OrganizerAddOnV2[]) =>
  addOns.map((addOn) => {
    const current = existing.find((candidate) => candidate.name.toLowerCase() === addOn.name.trim().toLowerCase());
    const variants = addOn.variants.length ? addOn.variants : [{ name: "", stock: addOn.stock }];
    return {
      ...(current ? { id: current.id } : {}),
      name: addOn.name.trim(),
      description: addOn.description?.trim() || undefined,
      priceKobo: toKobo(addOn.priceNaira),
      redemption: addOn.redemption,
      location: addOn.location?.trim() || undefined,
      maxPerTicket: Math.max(1, Math.round(addOn.maxPerTicket ?? 1)),
      transfersOnResale: addOn.transfersOnResale ?? false,
      active: addOn.active ?? true,
      variants: variants.map((variant) => {
        const kept = current?.variants.find((candidate) => candidate.name === variant.name);
        return { ...(kept ? { id: kept.id } : {}), name: variant.name, stock: Math.max(0, Math.round(variant.stock)) };
      }),
    };
  });

/** A code as v2 takes it: a fixed discount in kobo. */
export const toPromoInput = (promo: EventPromoCodePayload) => ({
  name: promo.name.trim(),
  code: promo.code.trim().toUpperCase(),
  discountType: promo.discountType,
  discountValue: promo.discountType === "fixed" ? toKobo(promo.discountValue) : Math.round(promo.discountValue),
  appliesTo: promo.appliesTo,
  maxUses: Math.max(0, Math.round(promo.maxUses ?? 0)),
  perUserLimit: Math.max(1, Math.round(promo.perUserLimit ?? 1)),
  endsAt: promo.endsAt || undefined,
  isPublic: promo.isPublic ?? false,
});

/* ---- promo codes ---- */

export interface OrganizerPromoV2 {
  id: string;
  name: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "ticket" | "addons";
  maxUses: number;
  perUserLimit: number;
  uses: number;
  endsAt: string | null;
  isPublic: boolean;
  active: boolean;
}

/* v2 counts uses per code but not what each gave away; the event's total
   discount comes from insights. */
export const toPromoCode = (promo: OrganizerPromoV2): EventPromoCodeApi => ({
  _id: promo.id,
  name: promo.name,
  code: promo.code,
  discountType: promo.discountType,
  discountValue: promo.discountType === "fixed" ? toNaira(promo.discountValue) : promo.discountValue,
  appliesTo: promo.appliesTo,
  maxUses: promo.maxUses,
  perUserLimit: promo.perUserLimit,
  endsAt: promo.endsAt,
  isPublic: promo.isPublic,
  active: promo.active,
  usedCount: promo.uses,
  remainingUses: promo.maxUses > 0 ? Math.max(0, promo.maxUses - promo.uses) : null,
  givenAwayNaira: 0,
  paidUseCount: promo.uses,
});

/* ---- attendees and sales ---- */

export interface RosterTicketV2 {
  id: string;
  code: string;
  version: number;
  status: string;
  usedAt: string | null;
  name: string;
  tierName: string;
}

const ticketStatus = (status: string): EventTicketApi["status"] => {
  switch (status) {
    case "used":
      return "used";
    case "cancelled":
      return "cancelled";
    case "refunded":
      return "refunded";
    default:
      return "paid";
  }
};

/** A door roster ticket as an attendee row. v2 never shows organizers buyers' emails. */
export const rosterToTicket = (page: EventPageV2, ticket: RosterTicketV2): EventTicketApi => {
  const tier = page.tiers.find((candidate) => candidate.name === ticket.tierName);
  const price = tier ? toNaira(tier.priceKobo) : 0;
  return {
    _id: ticket.id,
    eventId: page.event.id,
    organizerUserId: page.organizer.id,
    buyerUserId: "",
    quantity: 1,
    ticketCategoryName: ticket.tierName,
    unitPriceNaira: price,
    totalPriceNaira: price,
    currency: "NGN",
    status: ticketStatus(ticket.status),
    paymentProvider: price > 0 ? "paystack" : "none",
    attendeeName: ticket.name,
    attendeeEmail: "",
    ticketCode: ticket.code,
    barcodeValue: "",
    paidAt: null,
    usedAt: ticket.usedAt,
    createdAt: "",
    updatedAt: "",
  };
};

export interface SaleV2 {
  id: string;
  kind: string;
  status: string;
  quantity: number;
  totalKobo: number;
  organizerKobo: number;
  addOnsKobo: number;
  discountKobo: number;
  promoCode?: string;
  soldAt: string;
  dateId: string;
  startsAt: string;
  tierName: string;
  buyerName: string;
  buyerHandle: string | null;
}

/** One sale (an order) as the web's sales row. */
export const saleToTicket = (event: { id: string; name: string }, sale: SaleV2): EventTicketApi => ({
  _id: sale.id,
  eventId: { ...cardToEvent({
    id: event.id, status: "published", name: event.name, imageUrl: "", startsAt: sale.startsAt, endsAt: sale.startsAt,
    dateId: sale.dateId, repeats: false, timezone: "Africa/Lagos", venueName: null, address: "", city: "",
    isPaid: sale.totalKobo > 0, priceFromKobo: 0, currency: "NGN",
  }) },
  organizerUserId: "",
  buyerUserId: "",
  quantity: sale.quantity,
  ticketCategoryName: sale.tierName,
  unitPriceNaira: toNaira(sale.totalKobo / Math.max(1, sale.quantity)),
  totalPriceNaira: toNaira(sale.totalKobo),
  currency: "NGN",
  status: sale.status === "refunded" || sale.status === "refund_due" ? "refunded" : "paid",
  paymentProvider: sale.totalKobo > 0 ? "paystack" : "none",
  attendeeName: sale.buyerName,
  attendeeEmail: sale.buyerHandle ? `@${sale.buyerHandle}` : "",
  ticketCode: "",
  barcodeValue: "",
  paidAt: sale.soldAt,
  createdAt: sale.soldAt,
  updatedAt: sale.soldAt,
});

/** Numbered pages over a list the BFF already has whole. */
export const pageOf = <T>(items: T[], pageParam?: number | string | null, limitParam?: number | string | null): PaginatedResponse<T> => {
  const limit = Math.min(100, Math.max(1, Number(limitParam) || 20));
  const totalPages = Math.max(1, Math.ceil(items.length / limit));
  const page = Math.min(totalPages, Math.max(1, Number(pageParam) || 1));
  return {
    items: items.slice((page - 1) * limit, page * limit),
    page,
    limit,
    totalItems: items.length,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

export const isUuid = (value: string) => UUID.test(value);
