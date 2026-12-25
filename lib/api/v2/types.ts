/*
 * v2's response shapes, as the BFF reads them. Server-side only: the browser
 * keeps reading the web's own types in lib/types, which lib/api/v2/* adapts to.
 * Money is in kobo here.
 */

export interface PersonCardV2 {
  id: string;
  fullName: string;
  handle: string | null;
  avatarUrl: string;
  title?: string;
}

export interface CategoryV2 {
  slug: string;
  name: string;
  iconKey: string;
  description?: string;
}

/** An event at one date, as v2 lists show it. */
export interface EventCardV2 {
  /** On a featured card: what views and clicks are counted against. */
  adId?: string;
  id: string;
  status: string;
  name: string;
  imageUrl: string;
  startsAt: string;
  endsAt: string;
  dateId: string | null;
  repeats: boolean;
  timezone: string;
  venueName: string | null;
  address: string;
  city: string;
  isPaid: boolean;
  priceFromKobo: number;
  currency: string;
  saved?: boolean;
}

/** An event on Discover's map: a card's basics, and where it is. */
export interface MapPinV2 {
  eventId: string;
  dateId: string | null;
  name: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  startsAt: string;
  endsAt: string;
  venueName: string | null;
  isPaid: boolean;
  priceFromKobo: number;
  currency: string;
}

export interface CardPageV2<T> {
  items: T[];
  nextCursor: string | null;
}

export interface EventDateV2 {
  id: string;
  startsAt: string;
  endsAt: string;
  status?: string;
  ticketsValidFrom: string;
  ticketsValidUntil: string;
}

export interface EventTierV2 {
  id: string;
  name: string;
  description: string;
  priceKobo: number;
  remaining: number;
  availableFrom: string | null;
  availableUntil: string | null;
  /** "on_sale", "not_yet", "sale_ended", "sold_out" or "closed". */
  state: string;
  presale?: boolean;
  /** Organizer only. */
  quantity?: number;
  sold?: number;
}

export interface ReviewV2 {
  rating: number;
  review: string;
  updatedAt: string;
  person?: PersonCardV2;
}

export interface EventAddOnV2 {
  id: string;
  name: string;
  description: string;
  priceKobo: number;
  redemption: string;
  location: string;
  maxPerTicket: number;
  variants: { id: string; name: string; remaining: number }[];
}

export interface RecurrenceV2 {
  kind: string;
  interval: number;
  days?: number[];
  dayOfMonth?: number;
  weekOfMonth?: number;
  weekday?: number;
  until?: string | null;
}

export interface PublicPromoV2 {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "ticket" | "addons";
  endsAt: string | null;
}

/** GET /v2/events/{id}?date= — everything an event page shows. */
export interface EventPageV2 {
  event: {
    id: string;
    status: string;
    name: string;
    description: string;
    imageUrl: string;
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
    geofenceRadiusM: number;
    startsAt: string;
    endsAt: string;
    timezone: string;
    currency: string;
    isPaid: boolean;
    priceFromKobo: number;
    feeMode: "absorbed" | "passed_on";
    savedCount: number;
    cancelledAt: string | null;
    cancellationReason?: string;
    doorOpensMinutes: number;
    resale: { enabled: boolean; allowBids: boolean; maxMarkupPct: number; bidWindowHours: number };
    seriesEndsAt: string;
    phase: "upcoming" | "live" | "ended";
  };
  date: EventDateV2 | null;
  upcomingDates: EventDateV2[];
  recurrence: RecurrenceV2 | null;
  organizer: PersonCardV2;
  venue: { id: string; name: string; verified: boolean } | null;
  categories: CategoryV2[];
  tiers: EventTierV2[];
  viewer: {
    signedIn: boolean;
    role: string;
    saved: boolean;
    myRating: ReviewV2 | null;
    ticketCount: number;
    onWaitlist: boolean;
  };
  addOns: EventAddOnV2[];
  publicPromos: PublicPromoV2[];
  ratings: { average: number; count: number; recent: ReviewV2[] };
  manage?: { platformFeeBps: number; platformFeeFlatKobo: number; capacity: number; publishedAt: string | null };
}

export interface PriceV2 {
  baseKobo: number;
  feeKobo: number;
  discountKobo: number;
  totalKobo: number;
}

/** An order: a checkout, an upgrade or a resale purchase. */
export interface OrderV2 {
  id: string;
  /** "pending", "paid", "expired", "cancelled", "refund_due" or "refunded". */
  status: string;
  kind: "purchase" | "upgrade" | "resale";
  upgradeTicketId?: string;
  eventId: string;
  eventName: string;
  dateId: string;
  startsAt: string;
  endsAt: string;
  tierId: string;
  tierName: string;
  quantity: number;
  unitPrice: PriceV2;
  addOns: { variantId: string; addOnId: string; name: string; variant?: string; quantity: number; unitPrice: PriceV2 }[];
  addOnsKobo: number;
  totalKobo: number;
  currency: string;
  payment: { reference: string; authorizationUrl: string | null; accessCode: string | null } | null;
  holdExpiresAt: string | null;
  paidAt: string | null;
  ticketIds: string[];
  createdAt: string;
}

export interface PromoCheckV2 {
  code: string;
  appliesTo: "ticket" | "addons";
  unitPrice?: PriceV2;
  discountType: "percent" | "fixed";
  discountValue: number;
}

export interface ResaleListingV2 {
  id: string;
  dateId: string;
  startsAt: string;
  endsAt: string;
  tierName: string;
  priceKobo: number;
  feeKobo: number;
  buyerPaysKobo: number;
  currency: string;
  allowsBids: boolean;
  /** The most it can be resold for, so the most to offer. */
  maxPriceKobo: number;
  feeBps: number;
  feeFlatKobo: number;
  mine: boolean;
  listedAt: string;
}

/** GET /v2/events/{id}/resale: a ticket for sale, as a buyer sees it. */
export interface MarketListingV2 extends ResaleListingV2 {
  myBid: { amountKobo: number; buyerPaysKobo: number; status: string } | null;
  reservedUntil: string | null;
}

export interface ResaleBidV2 {
  id: string;
  amountKobo: number;
  /** open, accepted, paid, rejected, withdrawn or lapsed. */
  status: "open" | "accepted" | "paid" | "rejected" | "withdrawn" | "lapsed";
  createdAt: string;
  bidder: { id: string; fullName: string; handle: string | null; avatarUrl: string };
}

/** GET /v2/tickets/{id}/resale: a holder's resale options and listing. */
export interface ResaleOptionsV2 {
  canList: boolean;
  reason?: string;
  maxPriceKobo: number;
  allowsBids: boolean;
  currency: string;
  listing: {
    id: string;
    priceKobo: number;
    feeKobo: number;
    buyerPaysKobo: number;
    reservedUntil: string | null;
    beingPaidFor: boolean;
    listedAt: string;
    bids: ResaleBidV2[];
  } | null;
}

/* --- the wallet (GET /v2/me/tickets, /v2/tickets/{id}) --- */

export interface WalletAddOnV2 {
  addOnId: string;
  variantId: string;
  name: string;
  variant: string;
  quantity: number;
  redeemed: number;
  redemption: "door" | "desk" | "none";
  location: string;
  unitTotalKobo: number;
}

export interface WalletTicketV2 {
  id: string;
  code: string;
  barcode: string;
  attendeeName: string;
  tierName: string;
  paidKobo: number;
  orderId: string;
  state: "upcoming" | "open" | "used" | "expired" | "date_cancelled" | "refunded";
  usedAt: string | null;
  validFrom: string;
  validUntil: string;
  resale: {
    listingId: string;
    priceKobo: number;
    listedAt: string;
    reserved: boolean;
    reservedUntil: string | null;
    openBids: number;
    highestBidKobo: number | null;
  } | null;
  pendingTransfer: {
    id: string;
    toName: string;
    toHandle: string | null;
    /** Set when it was sent to an email address with no account yet. */
    toEmail?: string;
    createdAt: string;
    expiresAt: string;
  } | null;
  addOns: WalletAddOnV2[];
  canUpgrade: boolean;
}

export interface WalletDateV2 {
  eventId: string;
  eventName: string;
  imageUrl: string;
  dateId: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venueName: string | null;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  eventStatus: "draft" | "published" | "cancelled";
  cancellationReason: string;
  geofenceRadiusM: number;
  organizerId: string;
  organizerName: string;
  tickets: WalletTicketV2[];
}

export interface TransferV2 {
  id: string;
  ticketId: string;
  incoming: boolean;
  fromName: string;
  fromHandle: string | null;
  fromAvatarUrl: string;
  toName: string;
  toHandle: string | null;
  toEmail?: string;
  eventId: string;
  eventName: string;
  imageUrl: string;
  dateId: string;
  startsAt: string;
  tierName: string;
  createdAt: string;
  expiresAt: string;
}

export interface OrderSummaryV2 {
  id: string;
  status: "pending" | "paid" | "expired" | "cancelled" | "refund_due";
  kind: "purchase" | "upgrade" | "resale";
  eventId: string;
  eventName: string;
  eventImageUrl: string;
  dateId: string;
  startsAt: string;
  tierName: string;
  quantity: number;
  totalKobo: number;
  currency: string;
  paymentReference: string | null;
  paidAt: string | null;
  createdAt: string;
}


/* --- custom event pages --- */

export interface PageV2 {
  slug: string;
  previousSlugs: string[];
  status: "draft" | "published";
  theme: { preset: string; accent?: string; font?: string };
  blocks: { id: string; type: string; props?: Record<string, unknown> }[];
  seo: { title?: string; description?: string; imageUrl?: string; indexable?: boolean };
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface PageEditorV2 {
  page: PageV2 | null;
  suggestedSlug: string;
  starterBlocks: PageV2["blocks"] | null;
}

/** GET /v2/pages/{slug}. */
export interface PublicPageV2 {
  canonicalSlug: string;
  redirected: boolean;
  preview: boolean;
  theme: PageV2["theme"];
  seo: PageV2["seo"];
  blocks: PageV2["blocks"];
  event: EventPageV2;
}
