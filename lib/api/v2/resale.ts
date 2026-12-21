import type { EventTicketApi, TicketResaleBidApi } from "@/lib/types/organizer";
import type { MarketListingV2, ResaleBidV2, ResaleOptionsV2 } from "@/lib/api/v2/types";
import { toNaira } from "@/lib/api/v2/events";

/*
 * v2 sells resale tickets as listings. The web's marketplace was built on v1
 * tickets, so a listing stands in as one: its id is the listing id, which the
 * buyer's routes (offers, checkout) pass back as "ticketId". The holder's
 * routes take their real ticket id and look the listing up.
 */

const bidStatus = (status: string): TicketResaleBidApi["status"] =>
  status === "lapsed" ? "expired" : (status as TicketResaleBidApi["status"]);

export const listingToTicket = (eventId: string, listing: MarketListingV2): EventTicketApi => ({
  _id: listing.id,
  eventId,
  organizerUserId: "",
  buyerUserId: "",
  quantity: 1,
  ticketCategoryName: listing.tierName,
  unitPriceNaira: toNaira(listing.priceKobo),
  totalPriceNaira: toNaira(listing.priceKobo),
  currency: "NGN",
  status: "paid",
  paymentProvider: "paystack",
  attendeeName: "",
  attendeeEmail: "",
  ticketCode: "",
  barcodeValue: "",
  /* The asking price; the buyer also pays Vera's fee at checkout. */
  resaleStatus: listing.myBid?.status === "accepted" ? "offer-accepted" : "listed",
  resalePriceNaira: toNaira(listing.priceKobo),
  /* An accepted offer is paid at the offer, not the asking price. */
  resaleCheckoutNaira: toNaira(
    listing.myBid?.status === "accepted" && Date.parse(listing.reservedUntil ?? "") > Date.now()
      ? listing.myBid.buyerPaysKobo
      : listing.buyerPaysKobo,
  ),
  resaleQuantity: 1,
  resaleAllowBids: listing.allowsBids && !listing.mine,
  resaleListedAt: listing.listedAt,
  acceptedBidExpiresAt: listing.reservedUntil,
  myBid: listing.myBid
    ? {
        amountNaira: toNaira(listing.myBid.amountKobo),
        status: bidStatus(listing.myBid.status),
        expiresAt: listing.myBid.status === "accepted" ? listing.reservedUntil : null,
      }
    : null,
  createdAt: listing.listedAt,
  updatedAt: listing.listedAt,
});

export const toResaleBids = (
  ticketId: string,
  eventId: string,
  options: ResaleOptionsV2,
): TicketResaleBidApi[] =>
  (options.listing?.bids ?? []).map((bid: ResaleBidV2) => ({
    _id: bid.id,
    ticketId,
    eventId,
    sellerUserId: "",
    bidderUserId: "",
    amountNaira: toNaira(bid.amountKobo),
    status: bidStatus(bid.status),
    expiresAt: bid.status === "accepted" ? (options.listing?.reservedUntil ?? null) : null,
    createdAt: bid.createdAt,
  }));
