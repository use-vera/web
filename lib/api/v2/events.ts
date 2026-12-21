import type {
  CategoryApi,
  EventOrganizerSummary,
  PublicEventApi,
  PublicEventDetailsResponse,
} from "@/lib/types/event";
import type { CategoryV2, EventCardV2, EventPageV2, PersonCardV2 } from "@/lib/api/v2/types";

/*
 * The web's pages were built on v1's event shape. These turn v2's cards and
 * event pages into it, so the pages themselves don't change. Prices arrive
 * in kobo and leave in naira.
 *
 * What v2 doesn't have comes out empty: the organizer's trust badge, and on
 * list cards the organizer, tiers and counts (v2 lists carry none of them).
 */

export const toNaira = (kobo: number) => Math.round(kobo) / 100;
export const toKobo = (naira: number) => Math.round(naira * 100);

/** v2 names categories by slug, so the slug stands in as the id the web filters by. */
export const toCategory = (category: CategoryV2, index = 0): CategoryApi => ({
  _id: category.slug,
  name: category.name,
  slug: category.slug,
  iconKey: category.iconKey,
  description: category.description ?? "",
  sortOrder: index,
  isActive: true,
});

export const toOrganizer = (person: PersonCardV2): EventOrganizerSummary => ({
  _id: person.id,
  fullName: person.fullName,
  avatarUrl: person.avatarUrl || undefined,
  title: person.title || undefined,
});

/** A list card. One date of the event; the card has no organizer or tiers. */
export const cardToEvent = (card: EventCardV2): PublicEventApi => ({
  _id: card.id,
  organizerUserId: "",
  name: card.name,
  description: "",
  imageUrl: card.imageUrl || undefined,
  address: card.venueName ? `${card.venueName}, ${card.address}` : card.address,
  state: card.city,
  status: card.status === "draft" || card.status === "cancelled" ? card.status : "published",
  startsAt: card.startsAt,
  endsAt: card.endsAt,
  timezone: card.timezone,
  isPaid: card.isPaid,
  ticketPriceNaira: toNaira(card.priceFromKobo),
  currentTicketPriceNaira: toNaira(card.priceFromKobo),
  currency: "NGN",
  expectedTickets: 0,
  nextOccurrenceAt: card.startsAt,
  nextOccurrenceEndsAt: card.endsAt,
  soldTickets: 0,
  remainingTickets: 0,
  averageRating: 0,
  ratingsCount: 0,
  organizerBadge: null,
  adId: card.adId,
});

const recurrenceType = (kind?: string): NonNullable<PublicEventApi["recurrence"]>["type"] => {
  switch (kind) {
    case "weekly":
      return "weekly";
    case "monthly_day":
      return "monthly-day";
    case "monthly_weekday":
      return "monthly-weekday";
    default:
      return "none";
  }
};

/** A whole event page, for the event screens. */
export const pageToEvent = (page: EventPageV2): PublicEventApi => {
  const { event, date } = page;
  /* v1 kept presale beside the tiers, not as one; one main tier was a single
     "base" price with no categories. */
  const presale = page.tiers.find((tier) => tier.presale) ?? null;
  const tiers = page.tiers.filter((tier) => !tier.presale);
  const singlePrice = tiers.length === 1;
  const presaleOnSale = presale?.state === "on_sale";
  const prices = tiers.map((tier) => tier.priceKobo);
  const lowest = prices.length ? Math.min(...prices) : event.priceFromKobo;
  const remaining = tiers.reduce((sum, tier) => sum + Math.max(0, tier.remaining), 0);
  const sold = tiers.reduce((sum, tier) => sum + (tier.sold ?? 0), 0);
  const capacity =
    tiers.reduce((sum, tier) => sum + (tier.quantity ?? 0), 0) || page.manage?.capacity || remaining;
  const salesOpenAt = tiers
    .map((tier) => tier.availableFrom)
    .filter((value): value is string => Boolean(value))
    .sort()[0];

  return {
    _id: event.id,
    organizerUserId: toOrganizer(page.organizer),
    categoryIds: page.categories.map(toCategory),
    name: event.name,
    description: event.description,
    imageUrl: event.imageUrl || undefined,
    address: event.address,
    state: event.city,
    status: event.status === "draft" || event.status === "cancelled" ? event.status : "published",
    latitude: event.latitude,
    longitude: event.longitude,
    geofenceRadiusMeters: event.geofenceRadiusM,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    timezone: event.timezone,
    isPaid: event.isPaid,
    platformFeePercent: page.manage ? page.manage.platformFeeBps / 100 : 5,
    feeMode: event.feeMode === "passed_on" ? "passed_to_attendee" : "absorbed_by_organizer",
    ticketPriceNaira: toNaira(lowest),
    currentTicketPriceNaira: toNaira(presaleOnSale && presale ? presale.priceKobo : lowest),
    currency: "NGN",
    expectedTickets: capacity,
    ticketCategories: (singlePrice ? [] : tiers).map((tier) => ({
      _id: tier.id,
      name: tier.name,
      description: tier.description,
      priceNaira: toNaira(tier.priceKobo),
      quantity: tier.quantity ?? tier.remaining,
      availableFrom: tier.availableFrom,
      availableUntil: tier.availableUntil,
      onSale: tier.state === "on_sale",
      availabilityState:
        tier.state === "on_sale" ? "open" : tier.state === "not_yet" ? "upcoming" : "closed",
      soldCount: tier.sold ?? null,
      remaining: tier.remaining,
      soldOut: tier.state === "sold_out",
    })),
    addOns: page.addOns.map((addOn) => ({
      _id: addOn.id,
      name: addOn.name,
      description: addOn.description,
      priceNaira: toNaira(addOn.priceKobo),
      redemption:
        addOn.redemption === "desk" || addOn.redemption === "none" ? addOn.redemption : "door",
      location: addOn.location,
      maxPerTicket: addOn.maxPerTicket,
      transfersOnResale: false,
      /* An add-on with no sizes has one variant with an empty name in v2. */
      variants: addOn.variants.some((variant) => variant.name)
        ? addOn.variants.map((variant) => ({
            name: variant.name,
            released: variant.remaining,
            remaining: variant.remaining,
            soldOut: variant.remaining <= 0,
          }))
        : [],
      remaining: addOn.variants.reduce((sum, variant) => sum + variant.remaining, 0),
      soldOut: addOn.variants.every((variant) => variant.remaining <= 0),
    })),
    salePhase: presaleOnSale
      ? "presale"
      : !page.tiers.some((tier) => tier.state === "on_sale") &&
          page.tiers.some((tier) => tier.state === "not_yet")
        ? "upcoming"
        : "main",
    sales: {
      startsAt: salesOpenAt ?? null,
      presaleEnabled: Boolean(presale),
      presaleStartsAt: presale?.availableFrom ?? null,
      presaleEndsAt: presale?.availableUntil ?? null,
      presaleQuantity: presale?.quantity ?? presale?.remaining ?? 0,
      presalePriceNaira: presale ? toNaira(presale.priceKobo) : 0,
    },
    nextOccurrenceAt: date?.startsAt ?? event.startsAt,
    nextOccurrenceEndsAt: date?.endsAt ?? event.endsAt,
    soldTickets: sold,
    remainingTickets: remaining,
    averageRating: page.ratings.average,
    ratingsCount: page.ratings.count,
    organizerBadge: null,
    eventCenter: page.venue
      ? {
          _id: page.venue.id,
          name: page.venue.name,
          latitude: event.latitude,
          longitude: event.longitude,
          verified: page.venue.verified,
        }
      : null,
    recurrence: {
      type: recurrenceType(page.recurrence?.kind),
      interval: page.recurrence?.interval ?? 1,
      daysOfWeek: page.recurrence?.days ?? [],
      endsOn: page.recurrence?.until ?? null,
    },
    resale: {
      enabled: event.resale.enabled,
      allowBids: event.resale.allowBids,
      maxMarkupPercent: event.resale.maxMarkupPct,
      bidWindowHours: event.resale.bidWindowHours,
    },
  };
};

export const pageToDetails = (page: EventPageV2): PublicEventDetailsResponse => ({
  event: pageToEvent(page),
  ratings: {
    averageRating: page.ratings.average,
    ratingsCount: page.ratings.count,
    items: page.ratings.recent.map((review, index) => ({
      _id: `${page.event.id}-${review.person?.id ?? "someone"}-${index}`,
      eventId: page.event.id,
      userId: review.person ? toOrganizer(review.person) : "",
      rating: review.rating,
      review: review.review,
      createdAt: review.updatedAt,
    })),
  },
});
