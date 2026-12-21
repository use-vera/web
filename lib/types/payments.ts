/* How someone pays, and the cards they chose to keep (backend-v2/internal/payments). */

export const PAY_METHODS = ["card", "transfer", "bank", "ussd"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export interface SavedCardApi {
  id: string;
  /** "visa", "mastercard", "verve"; lower case. */
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  bank: string;
  expired: boolean;
}

export interface PaymentOptionsApi {
  cards: SavedCardApi[];
  methods: PayMethod[];
  canSaveCard: boolean;
}

/** Sent with whatever is being paid for. A saved card is charged at once, so
    v2 wants the total that was on screen and refuses any other. */
export type PayWith =
  | { method: PayMethod; saveCard?: boolean }
  | { cardId: string; amountKobo: number };

/** Refusals the payment dialog deals with itself. None of them charged anything. */
export const PAYMENT_CODES = [
  "AMOUNT_CHANGED",
  "CARD_DECLINED",
  "CARD_EXPIRED",
  "CARD_NOT_FOUND",
];

const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  verve: "Verve",
  "american express": "Amex",
};

/** "Visa •• 4081" */
export const cardName = (card: SavedCardApi) =>
  `${BRANDS[card.brand] ?? "Card"} •• ${card.last4}`;

/** "GTBank · expires 12/31" */
export const cardMeta = (card: SavedCardApi) =>
  [
    card.bank,
    `${card.expired ? "expired" : "expires"} ${String(card.expMonth).padStart(2, "0")}/${String(card.expYear).slice(-2)}`,
  ]
    .filter(Boolean)
    .join(" · ");
