/*
 * What a buyer pays, worked out the way v2 does (tickets/checkout.go), so the
 * total on screen is the one that gets charged. v2 still prices every order
 * itself, and refuses a saved card if the two ever disagree.
 */

const DEFAULT_FEE_PERCENT = 5;
/** Tickets carry ₦100 on top of the percentage; extras don't. */
const TICKET_FEE_FLAT_KOBO = 100_00;

const percentOf = (priceKobo: number, percent: number) =>
  Math.round((priceKobo * percent) / 100);

/** Vera's fee on one ticket, in kobo. A free ticket has none. */
export const ticketFeeKobo = (priceKobo: number, percent = DEFAULT_FEE_PERCENT) =>
  priceKobo > 0 ? percentOf(priceKobo, percent) + TICKET_FEE_FLAT_KOBO : 0;

/** Vera's fee on one extra, in kobo. */
export const addOnFeeKobo = (priceKobo: number, percent = DEFAULT_FEE_PERCENT) =>
  percentOf(priceKobo, percent);

/** Vera's fee when the organizer covers it: never more than the ticket. */
export const coveredTicketFeeKobo = (priceKobo: number, percent = DEFAULT_FEE_PERCENT) =>
  Math.min(ticketFeeKobo(priceKobo, percent), priceKobo);

/* --- what a payment is made of --- */

/** One line of a price breakdown. */
export interface PayLine {
  label: string;
  /** Negative for money off. */
  amountKobo: number;
  /** A fee the price already holds, shown but not added: amountKobo is 0. */
  includedKobo?: number;
}

/* What Paystack keeps from a local payment, as v2 estimates it
   (paystack.EstimateFee): 1.5% plus ₦100, without the ₦100 under ₦2,500, at
   most ₦2,000. */
const processingFeeOf = (totalKobo: number) =>
  totalKobo > 0
    ? Math.min(percentOf(totalKobo, 1.5) + (totalKobo >= 2_500_00 ? 100_00 : 0), 2_000_00)
    : 0;

/**
 * The fee added to an order, split into its two parts. feeKobo is everything
 * on top of the price: processing the payment is paid out of it, and the rest
 * is Vera's. With nothing added, coveredKobo is the fee the price already
 * holds, shown without changing the total.
 */
export const feeLines = (feeKobo: number, totalKobo: number, coveredKobo = 0): PayLine[] => {
  const covered = feeKobo > 0 ? 0 : Math.max(0, coveredKobo);
  const added = Math.max(0, feeKobo);
  const processing = Math.min(processingFeeOf(totalKobo), added + covered);
  const service = added + covered - processing;
  return covered > 0
    ? [
        { label: "Payment processing fee", amountKobo: 0, includedKobo: processing },
        { label: "Service fee", amountKobo: 0, includedKobo: service },
      ]
    : [
        { label: "Payment processing fee", amountKobo: processing },
        { label: "Service fee", amountKobo: service },
      ];
};

/** Vera's own price, an ad's: processing the payment comes out of it, and there's no service fee. */
export const ownPriceFeeLines = (totalKobo: number): PayLine[] => feeLines(0, totalKobo, processingFeeOf(totalKobo));

export const linesTotal = (lines: PayLine[]) =>
  lines.reduce((sum, line) => sum + line.amountKobo, 0);

/** What a vendor pays for a stall, before the total. */
export const stallPayLines = (price: { feeKobo: number; veraFeeKobo: number }): PayLine[] => [
  { label: "Stall fee, to the organiser", amountKobo: price.feeKobo },
  ...feeLines(price.veraFeeKobo, price.feeKobo + price.veraFeeKobo),
];
