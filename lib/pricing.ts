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
