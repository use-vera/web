import type { EventTicketApi, TicketAddOnApi, TicketCheckInResponse } from "@/lib/types/organizer";
import { addOnPurchaseId } from "@/lib/api/v2/tickets";

/* The door and the extras desk on v2. An extra is named by its order,
   variant and ticket (addOnPurchaseId), which handing it over needs. */

export interface DoorAddOnV2 {
  orderId: string;
  variantId: string;
  name: string;
  variant: string;
  quantity: number;
  redeemed: number;
  location: string;
  redemption?: "door" | "desk" | "none";
}

export interface ScanV2 {
  admitted: boolean;
  reason?: string;
  distanceM?: number;
  ticket?: { ticketId: string; code: string; name: string; avatarUrl: string; tierName: string; addOns: DoorAddOnV2[] };
  name?: string;
  usedAt?: string;
  usedBy?: string;
}

export interface DeskTicketV2 {
  ticketId: string;
  code: string;
  status: string;
  orderId: string;
  dateId: string;
  startsAt: string;
  dateStatus: string;
  usedAt: string | null;
  tierName: string;
  name: string;
  avatarUrl: string;
  addOns: (DoorAddOnV2 & { addOnId: string })[];
}

export const toTicketAddOn = (ticketId: string, addOn: DoorAddOnV2): TicketAddOnApi => ({
  _id: addOnPurchaseId(addOn.orderId, addOn.variantId, ticketId),
  name: addOn.name,
  variantName: addOn.variant || undefined,
  redemption: addOn.redemption ?? "door",
  location: addOn.location || undefined,
  quantity: addOn.quantity,
  redeemedQuantity: addOn.redeemed,
  status: addOn.redeemed >= addOn.quantity ? "redeemed" : "paid",
  unitPriceNaira: 0,
});

const doorTicket = (eventId: string, id: string, code: string, name: string, tier: string, status: EventTicketApi["status"], usedAt: string | null): EventTicketApi => ({
  _id: id,
  eventId,
  organizerUserId: "",
  buyerUserId: "",
  quantity: 1,
  ticketCategoryName: tier,
  unitPriceNaira: 0,
  totalPriceNaira: 0,
  currency: "NGN",
  status,
  paymentProvider: "none",
  attendeeName: name,
  attendeeEmail: "",
  ticketCode: code,
  barcodeValue: "",
  usedAt,
  createdAt: "",
  updatedAt: "",
});

/** What a door says when a ticket doesn't go in (other than "already in"). */
export const refusal = (scan: ScanV2) => {
  switch (scan.reason) {
    case "away":
      return `Their phone says they're about ${Math.max(0, Math.round(scan.distanceM ?? 0))} m from the venue.`;
    case "forged":
      return "That isn't a Vera ticket.";
    case "wrong_date":
      return "That ticket is for another date.";
    case "old_barcode":
      return "That's an old code: the ticket was sent on. Ask for the latest one.";
    case "too_early":
      return "The door isn't open yet.";
    case "too_late":
      return "Check-in has closed for this date.";
    case "date_cancelled":
      return "This date was called off.";
    case "not_valid":
      return "That ticket isn't valid any more.";
    default:
      return "No ticket with that code for this event.";
  }
};

export const toCheckIn = (eventId: string, scan: ScanV2): TicketCheckInResponse => {
  if (scan.admitted && scan.ticket) {
    const ticket = scan.ticket;
    return {
      ticket: doorTicket(eventId, ticket.ticketId, ticket.code, ticket.name, ticket.tierName, "used", new Date().toISOString()),
      alreadyUsed: false,
      checkedInAt: new Date().toISOString(),
      addOns: ticket.addOns.map((addOn) => toTicketAddOn(ticket.ticketId, addOn)),
    };
  }
  /* Already in: the door shows who and when. */
  return {
    ticket: doorTicket(eventId, "", "", scan.name ?? "", "", "used", scan.usedAt ?? null),
    alreadyUsed: true,
    checkedInAt: scan.usedAt ?? null,
    addOns: [],
  };
};

const deskStatus = (ticket: DeskTicketV2): EventTicketApi["status"] => {
  if (ticket.status === "used") return "used";
  if (ticket.status === "cancelled" || ticket.dateStatus === "cancelled") return "cancelled";
  if (ticket.status === "refunded") return "refunded";
  return "paid";
};

export const toLookup = (eventId: string, ticket: DeskTicketV2): TicketCheckInResponse => ({
  ticket: doorTicket(eventId, ticket.ticketId, ticket.code, ticket.name, ticket.tierName, deskStatus(ticket), ticket.usedAt),
  alreadyUsed: ticket.status === "used",
  checkedInAt: ticket.usedAt,
  addOns: ticket.addOns.map((addOn) => toTicketAddOn(ticket.ticketId, addOn)),
});
