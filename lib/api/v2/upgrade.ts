import { backendData } from "@/lib/api/backend";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { toNaira } from "@/lib/api/v2/events";
import { coveredTicketFeeKobo, ticketFeeKobo } from "@/lib/pricing";
import type { WalletDateV2 } from "@/lib/api/v2/types";
import type { TicketUpgradeOptionsApi } from "@/lib/types/event";

/**
 * The tiers a ticket could move up to on its date, priced as the difference.
 * v2 prices the upgrade itself when it's started; this is what the sheet shows.
 */
export const fetchUpgradeOptions = async (ticketId: string): Promise<TicketUpgradeOptionsApi> => {
  const date = await backendData<WalletDateV2>("get", `/tickets/${encodeURIComponent(ticketId)}`);
  const ticket = date.tickets[0];
  const page = await fetchEventPage(date.eventId, date.dateId);
  const current = page.tiers.find((tier) => !tier.presale && tier.name === ticket.tierName);
  /* A tier as the buyer pays for it, and what they've paid already: the
     difference is exactly what v2 charges. */
  const passedOn = page.event.feeMode === "passed_on";
  const feeOf = (priceKobo: number) =>
    (passedOn ? ticketFeeKobo : coveredTicketFeeKobo)(
      priceKobo,
      page.manage ? page.manage.platformFeeBps / 100 : undefined,
    );
  const buyerPays = (priceKobo: number) => priceKobo + (passedOn ? feeOf(priceKobo) : 0);

  return {
    ticketId,
    quantity: 1,
    paidNaira: toNaira(ticket.paidKobo),
    currentTierName: ticket.tierName,
    options: page.tiers
      .filter((tier) => !tier.presale)
      .map((tier) => {
        const isCurrent = tier.id === current?.id;
        const difference = Math.max(0, buyerPays(tier.priceKobo) - ticket.paidKobo);
        /* The fee's part of it is what the fee grows by. */
        const fee = Math.min(
          difference,
          Math.max(0, feeOf(tier.priceKobo) - feeOf(current?.priceKobo ?? 0)),
        );
        const onSale = tier.state === "on_sale";
        return {
          _id: tier.id,
          name: tier.name,
          priceNaira: toNaira(buyerPays(tier.priceKobo)),
          isCurrent,
          remaining: tier.remaining,
          soldOut: tier.state === "sold_out",
          onSale,
          differenceNaira: toNaira(difference),
          feeNaira: passedOn ? toNaira(fee) : 0,
          coveredFeeNaira: passedOn ? 0 : toNaira(fee),
          upgradable:
            !isCurrent && onSale && difference > 0 && ticket.canUpgrade && ticket.state !== "used",
        };
      }),
  };
};
