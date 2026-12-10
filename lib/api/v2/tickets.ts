import { toNaira } from "@/lib/api/v2/events";
import type { WalletDateV2, WalletTicketV2 } from "@/lib/api/v2/types";
import type { EventAddOnPurchaseApi, MyTicketApi, MyTicketsQuery } from "@/lib/types/event";
import type { PaginatedResponse } from "@/lib/types/event";

/*
 * v2's wallet is grouped by date, one ticket per seat. The web's ticket pages
 * read v1's flat ticket rows, so each v2 ticket becomes one row with its
 * date's event folded in.
 */

/** An extra's id: its order, variant and ticket, which handing it over needs. */
export const addOnPurchaseId = (orderId: string, variantId: string, ticketId: string) =>
  `${orderId}:${variantId}:${ticketId}`;

export const parseAddOnPurchaseId = (id: string) => {
  const [orderId = "", variantId = "", ticketId = ""] = id.split(":");
  return { orderId, variantId, ticketId };
};

const toAddOn = (ticket: WalletTicketV2, addOn: WalletTicketV2["addOns"][number]): EventAddOnPurchaseApi => ({
  _id: addOnPurchaseId(ticket.orderId, addOn.variantId, ticket.id),
  ticketId: ticket.id,
  addOnId: addOn.addOnId,
  name: addOn.name,
  variantName: addOn.variant || undefined,
  redemption: addOn.redemption,
  location: addOn.location,
  unitPriceNaira: toNaira(addOn.unitTotalKobo),
  quantity: addOn.quantity,
  redeemedQuantity: addOn.redeemed,
  status: addOn.redeemed >= addOn.quantity ? "redeemed" : "paid",
});

const statusOf = (date: WalletDateV2, ticket: WalletTicketV2): MyTicketApi["status"] => {
  if (ticket.state === "used") return "used";
  if (ticket.state === "date_cancelled" || date.eventStatus === "cancelled") return "cancelled";
  if (ticket.state === "expired") return "expired";
  if (ticket.state === "refunded") return "refunded";
  return "paid";
};

export const toMyTicket = (date: WalletDateV2, ticket: WalletTicketV2): MyTicketApi => {
  const addOns = ticket.addOns.map((addOn) => toAddOn(ticket, addOn));
  const outstanding = addOns.reduce(
    (sum, addOn) => sum + Math.max(0, addOn.quantity - addOn.redeemedQuantity),
    0,
  );
  return {
    _id: ticket.id,
    eventId: {
      _id: date.eventId,
      organizerUserId: { _id: date.organizerId, fullName: date.organizerName },
      name: date.eventName,
      imageUrl: date.imageUrl || undefined,
      address: date.venueName ? `${date.venueName}, ${date.address}` : date.address,
      state: date.city,
      startsAt: date.startsAt,
      endsAt: date.endsAt,
      timezone: date.timezone,
      isPaid: ticket.paidKobo > 0,
      ticketPriceNaira: toNaira(ticket.paidKobo),
      currency: "NGN",
      nextOccurrenceAt: date.startsAt,
      nextOccurrenceEndsAt: date.endsAt,
    },
    quantity: 1,
    ticketCategoryId: null,
    ticketCategoryName: ticket.tierName,
    addOns,
    addOnSummary: addOns.length
      ? { count: addOns.length, quantity: addOns.reduce((sum, addOn) => sum + addOn.quantity, 0), outstanding }
      : null,
    unitPriceNaira: toNaira(ticket.paidKobo),
    totalPriceNaira: toNaira(ticket.paidKobo),
    currency: "NGN",
    status: statusOf(date, ticket),
    attendeeName: ticket.attendeeName,
    attendeeEmail: "",
    ticketCode: ticket.code,
    barcodeValue: ticket.barcode,
    paidAt: ticket.validFrom,
    usedAt: ticket.usedAt,
    cancelledAt: null,
    resaleStatus: ticket.resale ? (ticket.resale.reserved ? "offer-accepted" : "listed") : "none",
    resalePriceNaira: ticket.resale ? toNaira(ticket.resale.priceKobo) : null,
    resaleQuantity: ticket.resale ? 1 : null,
    resaleAllowBids: Boolean(ticket.resale),
    openBidsCount: ticket.resale?.openBids ?? 0,
    highestBidNaira: ticket.resale?.highestBidKobo ? toNaira(ticket.resale.highestBidKobo) : 0,
    createdAt: ticket.validFrom,
  };
};

export const walletToTickets = (dates: WalletDateV2[]) =>
  dates.flatMap((date) => date.tickets.map((ticket) => ({ order: ticket.orderId, row: toMyTicket(date, ticket) })));

/**
 * The web's filters and page numbers over the whole wallet. A person's
 * tickets fit in memory, and v2 returns them in one query.
 */
export const pageTickets = (
  rows: { order: string; row: MyTicketApi }[],
  query: MyTicketsQuery,
): PaginatedResponse<MyTicketApi> => {
  const search = query.search?.trim().toLowerCase() ?? "";
  const filtered = rows
    .filter(({ order }) => !query.purchaseBatchId || order === query.purchaseBatchId)
    .filter(({ row }) => !query.status || query.status === "all" || row.status === query.status)
    .filter(({ row }) => {
      if (!search) return true;
      const event = typeof row.eventId === "string" ? null : row.eventId;
      return [event?.name, row.ticketCode, row.attendeeName, row.ticketCategoryName]
        .some((value) => value?.toLowerCase().includes(search));
    })
    .map(({ row }) => row);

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
