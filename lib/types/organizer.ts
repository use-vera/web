import {
  type EventRatingApi,
  type PaginatedResponse,
  type PublicEventApi,
} from "@/lib/types/event";
import { type AuthUser } from "@/lib/types/auth";

/**
 * Organizer-side shapes. These mirror the real backend contracts the mobile
 * app already consumes (see shared/services/types.ts) rather than a
 * web-specific reinterpretation of them. The same endpoints serve both.
 */

export type OrganizerEventApi = PublicEventApi;

export interface OrganizerEventDetails {
  event: OrganizerEventApi;
  ratings: {
    averageRating: number;
    ratingsCount: number;
    items: EventRatingApi[];
  };
}

export type EventStatusFilter = "all" | "draft" | "published" | "cancelled";

export interface MyEventsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: EventStatusFilter;
}

export type TicketStatus =
  | "pending"
  | "paid"
  | "cancelled"
  | "used"
  | "expired"
  | "refunded";

export type TicketStatusFilter = "all" | TicketStatus;

export interface EventTicketsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: TicketStatusFilter;
}

export interface EventTicketApi {
  _id: string;
  eventId: string | OrganizerEventApi;
  organizerUserId: string | AuthUser;
  buyerUserId: string | AuthUser;
  quantity: number;
  ticketCategoryId?: string | null;
  ticketCategoryName?: string;
  unitPriceNaira: number;
  totalPriceNaira: number;
  currency: "NGN";
  status: TicketStatus;
  paymentProvider: "none" | "paystack";
  paymentReference?: string | null;
  attendeeName: string;
  attendeeEmail: string;
  ticketCode: string;
  barcodeValue: string;
  paidAt?: string | null;
  usedAt?: string | null;
  cancelledAt?: string | null;
  resaleStatus?: "none" | "listed" | "offer-accepted";
  resalePriceNaira?: number | null;
  /** What a buyer is charged: the price plus Vera's fee. */
  resaleCheckoutNaira?: number | null;
  /** The part of resaleCheckoutNaira that's fees. */
  resaleFeeNaira?: number;
  /** The most it can be resold for, so the most to offer. */
  resaleMaxNaira?: number;
  /** Vera's fee on an offer: a percentage and a fixed part. */
  resaleFeeRate?: { bps: number; flatKobo: number };
  resaleQuantity?: number | null;
  resaleAllowBids?: boolean;
  resaleListedAt?: string | null;
  acceptedBidExpiresAt?: string | null;
  openBidsCount?: number;
  highestBidNaira?: number;
  myBid?: {
    amountNaira: number;
    status: "open" | "accepted" | "rejected" | "expired" | "paid" | "withdrawn";
    expiresAt?: string | null;
  } | null;
  lastTransferredAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/* --- exports --- */

export type ExportKind = "tickets" | "attendees" | "finance";
export type ExportFormat = "csv" | "json";

export interface EventExportSummaryApi {
  totalTicketsSold: number;
  totalAttendeesCheckedIn: number;
  freeTickets: number;
  paidTickets: number;
  grossRevenueNaira: number;
  checkInRate: number;
  topTicketType: string;
}

export interface EventExportApi {
  _id: string;
  eventId: string | OrganizerEventApi;
  kind: ExportKind;
  format: ExportFormat;
  status: "ready" | "failed";
  fileName: string;
  mimeType: string;
  rowCount: number;
  generatedAt: string;
  dateRangeFrom?: string | null;
  dateRangeTo?: string | null;
  columns?: string[];
  previewRows?: Array<Record<string, unknown>>;
  summary?: EventExportSummaryApi;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventExportPreviewApi {
  _id: string;
  fileName: string;
  format: ExportFormat;
  mimeType: string;
  rowCount: number;
  generatedAt: string;
  columns: string[];
  previewRows: Array<Record<string, unknown>>;
  summary: EventExportSummaryApi;
}

export interface CreateEventExportPayload {
  kind: ExportKind;
  format?: ExportFormat;
  from?: string;
  to?: string;
}

/* --- ratings / insights --- */

export interface EventRatingsResponse extends PaginatedResponse<EventRatingApi> {
  averageRating: number;
  ratingsCount: number;
  myRating: { rating: number; review?: string; updatedAt: string } | null;
}

/* --- door check-in --- */

export interface TicketCheckInPayload {
  code: string;
  eventId?: string;
  override?: boolean;
}

/** One add-on a ticket holds, as the door and the desk see it. */
export interface TicketAddOnApi {
  _id: string;
  name: string;
  variantName?: string;
  /** Where it is handed over. "none" prints on the ticket and is collected nowhere. */
  redemption: "door" | "desk" | "none";
  location?: string;
  quantity: number;
  redeemedQuantity: number;
  status: "pending" | "paid" | "redeemed" | "cancelled" | "refunded";
  redeemedAt?: string | null;
  unitPriceNaira: number;
}

export interface TicketCheckInResponse {
  ticket: EventTicketApi;
  alreadyUsed: boolean;
  checkedInAt?: string | null;
  /** What this ticket still holds. The scan is what tells a door about them. */
  addOns?: TicketAddOnApi[];
}

/** One add-on's standing across the whole event. */
export interface AddOnFulfilmentItem {
  addOnId: string;
  name: string;
  variantName: string;
  sold: number;
  collected: number;
  outstanding: number;
}

/* --- create / cancel --- */

export interface EventTicketCategoryPayload {
  name: string;
  description?: string;
  quantity: number;
  priceNaira?: number;
  /** Empty string means "no bound". Converted to null on the way out. */
  availableFrom?: string | null;
  availableUntil?: string | null;
}

export interface EventRecurrencePayload {
  type: "none" | "weekly" | "monthly-day" | "monthly-weekday";
  interval?: number;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  endsOn?: string;
}

export interface EventSalesPayload {
  startsAt?: string | null;
  presaleEnabled?: boolean;
  presaleStartsAt?: string | null;
  presaleEndsAt?: string | null;
  presaleQuantity?: number;
  presalePriceNaira?: number;
}

export interface EventCenterSuggestion {
  _id: string;
  name: string;
  latitude: number;
  longitude: number;
  verified?: boolean;
  usageCount?: number;
  successfulEventsCount?: number;
}

export interface GeocodeResult {
  label: string;
  name: string;
  latitude: number;
  longitude: number;
  state: string;
  country: string;
}

export interface UploadedAsset {
  url: string;
  publicId?: string;
  resourceType?: string;
}

/** An extra sold alongside a ticket, collected at the event. */
export interface EventAddOnPayload {
  name: string;
  description?: string;
  priceNaira: number;
  redemption: "door" | "desk" | "none";
  location?: string;
  stock: number;
  variants: { name: string; stock: number }[];
  maxPerTicket?: number;
  transfersOnResale?: boolean;
  active?: boolean;
}

export interface EventPromoCodePayload {
  name: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "ticket" | "addons";
  maxUses?: number;
  perUserLimit?: number;
  endsAt?: string | null;
  /** Listed on the event for anyone to see and tap. */
  isPublic?: boolean;
  active?: boolean;
}

/** One of an organizer's codes, with what it has cost them so far. */
export interface EventPromoCodeApi {
  _id: string;
  name: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "ticket" | "addons";
  maxUses: number;
  perUserLimit: number;
  endsAt: string | null;
  isPublic: boolean;
  active: boolean;
  usedCount: number;
  /** Null when the code has no ceiling. */
  remainingUses: number | null;
  givenAwayNaira: number;
  paidUseCount: number;
}

export interface EventPromoCodesResponse {
  items: EventPromoCodeApi[];
  givenAwayNaira: number;
  paidUseCount: number;
}

export interface CreateEventPayload {
  addOns?: EventAddOnPayload[];
  promoCodes?: EventPromoCodePayload[];
  name: string;
  description?: string;
  imageUrl?: string;
  address: string;
  state?: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters?: number;
  categoryIds?: string[];
  startsAt: string;
  endsAt: string;
  timezone?: string;
  isPaid?: boolean;
  feeMode?: "absorbed_by_organizer" | "passed_to_attendee";
  ticketPriceNaira?: number;
  expectedTickets: number;
  ticketCategories?: EventTicketCategoryPayload[];
  resale?: {
    enabled: boolean;
    allowBids: boolean;
    maxMarkupPercent: number;
    bidWindowHours: number;
  };
  recurrence?: EventRecurrencePayload;
  sales?: EventSalesPayload;
  eventCenterId?: string;
  status?: "draft" | "published";
}

/** Refunding the purchase a ticket came from: v2 refunds whole purchases. */
export interface PurchaseRefundApi {
  orderId: string;
  buyerName: string;
  /** Every ticket bought with it, all of which stop working. */
  tickets: number;
  refundNaira: number;
  /** What Paystack keeps from the refund, taken from the organizer's wallet. */
  costNaira: number;
}

export interface CancelEventResponse {
  event: OrganizerEventApi;
  affectedTicketCount: number;
  totalRefundNaira: number;
}

/* --- resale --- */

export interface TicketResaleBidApi {
  _id: string;
  ticketId: string;
  eventId: string;
  sellerUserId: string | AuthUser;
  bidderUserId: string | { id: string; fullName: string; handle: string | null; avatarUrl: string };
  amountNaira: number;
  status: "open" | "accepted" | "rejected" | "expired" | "paid" | "withdrawn";
  respondedAt?: string | null;
  expiresAt?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

/** A holder's offers, with what v2 lets them list the ticket for. */
export interface TicketResaleBidsApi extends PaginatedResponse<TicketResaleBidApi> {
  rules: {
    canList: boolean;
    /** Why not, for the seller to read. Empty when they can. */
    reason: string;
    maxPriceNaira: number;
  };
}

export interface CreateResalePayload {
  priceNaira: number;
  quantity?: number;
  allowBids?: boolean;
}
