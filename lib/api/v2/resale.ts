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

/** What buying it now costs. An accepted offer is paid at the offer, not the asking price. */
const payable = (listing: MarketListingV2) => {
  const { myBid } = listing;
  return myBid?.status === "accepted" && Date.parse(listing.reservedUntil ?? "") > Date.now()
    ? { totalKobo: myBid.buyerPaysKobo, feeKobo: myBid.buyerPaysKobo - myBid.amountKobo }
    : { totalKobo: listing.buyerPaysKobo, feeKobo: listing.feeKobo };
};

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
  resaleCheckoutNaira: toNaira(payable(listing).totalKobo),
  resaleFeeNaira: toNaira(payable(listing).feeKobo),
  resaleMaxNaira: toNaira(listing.maxPriceKobo),
  resaleFeeRate: { bps: listing.feeBps, flatKobo: listing.feeFlatKobo },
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
    bidderUserId: {
      id: bid.bidder.id,
      fullName: bid.bidder.fullName,
      handle: bid.bidder.handle,
      avatarUrl: bid.bidder.avatarUrl,
    },
    amountNaira: toNaira(bid.amountKobo),
    status: bidStatus(bid.status),
    expiresAt: bid.status === "accepted" ? (options.listing?.reservedUntil ?? null) : null,
    createdAt: bid.createdAt,
  }));
