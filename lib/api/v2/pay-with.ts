import { PAY_METHODS, type PayMethod, type PayWith } from "@/lib/types/payments";

/**
 * The payment choice from a browser's request, with nothing else let through.
 * Left out, v2 sends the buyer to Paystack's page with every way to pay. The
 * amount isn't a price: v2 works that out, and only charges if they agree.
 */
export const payWithFrom = (body: unknown): PayWith | undefined => {
  const choice = (body as { payWith?: Record<string, unknown> } | null)?.payWith;
  if (!choice || typeof choice !== "object") {
    return undefined;
  }
  if (typeof choice.cardId === "string") {
    return { cardId: choice.cardId, amountKobo: Number(choice.amountKobo) || 0 };
  }
  if (PAY_METHODS.includes(choice.method as PayMethod)) {
    return { method: choice.method as PayMethod, saveCard: choice.saveCard === true };
  }
  return undefined;
};
