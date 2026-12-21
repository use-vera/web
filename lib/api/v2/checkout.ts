import type {
  AvailablePromoCodeApi,
  SelectedAddOnPayload,
  TicketPurchaseResponse,
  VerifyTicketResponse,
} from "@/lib/types/event";
import type { EventPageV2, EventTierV2, OrderV2 } from "@/lib/api/v2/types";
import { toNaira } from "@/lib/api/v2/events";

/** A 4xx the BFF raises itself, shaped like v2's. */
export class CheckoutInputError extends Error {
  constructor(
    message: string,
    readonly code = "VALIDATION_FAILED",
    readonly status = 400,
  ) {
    super(message);
  }
}

/**
 * The tier to buy. The web sends a tier id when the event has several; with
 * one main tier (shown as a single price) it sends none, and the presale tier
 * wins while it's on sale, as the page shows it.
 */
export const resolveTier = (page: EventPageV2, tierId?: string): EventTierV2 => {
  if (tierId) {
    const tier = page.tiers.find((candidate) => candidate.id === tierId);
    if (!tier) {
      throw new CheckoutInputError("That ticket type isn't on this date.");
    }
    return tier;
  }
  const presale = page.tiers.find((tier) => tier.presale && tier.state === "on_sale");
  const main = page.tiers.filter((tier) => !tier.presale);
  const tier = presale ?? main.find((candidate) => candidate.state === "on_sale") ?? main[0];
  if (!tier) {
    throw new CheckoutInputError("This event has no tickets.", "NOT_ON_SALE_YET", 409);
  }
  return tier;
};

/** The web names add-on options by add-on and variant name; v2 by variant id. */
export const resolveAddOns = (page: EventPageV2, picked: SelectedAddOnPayload[] = []) =>
  picked
    .filter((item) => item.quantity > 0)
    .map((item) => {
      const addOn = page.addOns.find((candidate) => candidate.id === item.addOnId);
      const variant = addOn?.variants.find(
        (candidate) => candidate.name === (item.variantName ?? ""),
      ) ?? (addOn && addOn.variants.length === 1 ? addOn.variants[0] : undefined);
      if (!addOn || !variant) {
        throw new CheckoutInputError("One of the extras isn't available any more.");
      }
      return { variantId: variant.id, quantity: item.quantity, priceKobo: addOn.priceKobo };
    });

const ticketStatus = (order: OrderV2): TicketPurchaseResponse["ticket"]["status"] => {
  switch (order.status) {
    case "paid":
      return "paid";
    case "expired":
      return "expired";
    case "cancelled":
    case "refund_due":
    case "refunded":
      return "cancelled";
    default:
      return "pending";
  }
};

/**
 * v2's order in the web's purchase shape. The web verifies by the "ticket" id
 * it gets back, so that id is the order's: /api/tickets/{id}/verify verifies
 * the order.
 */
export const toPurchase = (order: OrderV2, platformFeePercent: number, feeMode: string): TicketPurchaseResponse => {
  const base = order.unitPrice.baseKobo * order.quantity;
  const fee = order.unitPrice.feeKobo * order.quantity;
  return {
    /* Pending with nowhere to pay is a saved card Paystack hasn't answered
       for: not bought until it's verified, and never to be paid again. */
    requiresPayment: order.status === "pending",
    ticket: { _id: order.id, ticketCode: "", barcodeValue: "", status: ticketStatus(order) },
    ticketIds: order.ticketIds,
    purchaseBatchId: order.id,
    payment: order.payment?.authorizationUrl
      ? {
          reference: order.payment.reference,
          authorizationUrl: order.payment.authorizationUrl,
          accessCode: order.payment.accessCode ?? "",
        }
      : null,
    pricingBreakdown: {
      basePriceNaira: toNaira(base),
      veraFeeNaira: toNaira(fee),
      totalCheckoutNaira: toNaira(order.totalKobo),
      organizerNetNaira: toNaira(base - (feeMode === "passed_on" ? 0 : fee)),
      platformFeePercent,
      feeMode: feeMode === "passed_on" ? "passed_to_attendee" : "absorbed_by_organizer",
    },
  };
};

export const toVerified = (order: OrderV2): VerifyTicketResponse => ({
  ticket: { _id: order.id, ticketCode: "", barcodeValue: "", status: ticketStatus(order) },
  paymentStatus: order.status === "paid" ? "success" : order.status,
  alreadyVerified: order.status === "paid",
  purchaseBatchId: order.id,
});

export const toAvailablePromos = (page: EventPageV2): AvailablePromoCodeApi[] =>
  page.publicPromos.map((promo) => ({
    _id: promo.code,
    name: promo.code,
    code: promo.code,
    discountType: promo.discountType,
    /* A fixed amount is kobo in v2 and naira on the web. */
    discountValue: promo.discountType === "fixed" ? toNaira(promo.discountValue) : promo.discountValue,
    appliesTo: promo.appliesTo,
    endsAt: promo.endsAt,
  }));
