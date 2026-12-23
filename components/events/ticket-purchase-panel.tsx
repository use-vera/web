"use client";

import { usePay } from "@/components/payments/use-pay";
import { useAuthModal } from "@/components/auth/auth-modal-provider";
import Button from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getEventPurchasability } from "@/lib/event-status";
import { formatKobo, formatNairaAmount } from "@/lib/format-currency";
import { PriceLines } from "@/components/payments/price-breakdown";
import { addOnFeeKobo, coveredTicketFeeKobo, feeLines, ticketFeeKobo, type PayLine } from "@/lib/pricing";
import { useSession } from "@/lib/hooks/use-auth";
import {
  useAvailablePromoCodes,
  useCancelOrder,
  useInitializeTicketPurchase,
  usePreviewPromoCode,
  useVerifyTicketPayment,
} from "@/lib/hooks/use-tickets";
import PromoCodeField, {
  type AppliedPromoCode,
} from "@/components/events/promo-code-field";
import { getApiErrorMessage } from "@/lib/api/error-message";
import {
  type EventTicketCategoryApi,
  type PublicEventApi,
} from "@/lib/types/event";
import { type AddOnSelection } from "@/components/events/add-on-picker";
import { cn } from "@/lib/utils";
import { Check, Loader2, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const MAX_PER_PURCHASE = 10;

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

type Step = "picking" | "awaiting-payment" | "verifying";

/**
 * Checkout for the full event page. Mirrors the modal's flow. Tier, quantity,
 * Paystack popup, then verify with retry because the webhook and the popup
 * close race each other, but laid out for a page rather than a dialog.
 */
export const TicketPurchasePanel = ({
  event,
  initialTierId,
  addOnSelection = {},
}: {
  event: PublicEventApi;
  /* Owned by the page: the picker sits in the main column while the running
     total lives here, which is the whole point of the desktop layout. */
  addOnSelection?: AddOnSelection;
  /* Set when someone arrived from a published landing page having already
     picked a tier there. Landing on "General" after clicking "VIP" reads as
     the link being broken. */
  initialTierId?: string;
}) => {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();
  const sessionQuery = useSession();
  const initialize = useInitializeTicketPurchase(event._id);
  const verify = useVerifyTicketPayment();
  const { pay, payDialogs } = usePay();
  const cancelOrder = useCancelOrder();
  const previewPromo = usePreviewPromoCode(event._id);
  const availablePromoCodes = useAvailablePromoCodes(event._id);

  const tiers = event.ticketCategories ?? [];
  /* The server marks each tier's window state; only open ones are buyable. */
  const sellableTiers = tiers.filter((tier) => tier.onSale !== false);
  const requested = initialTierId
    ? (tiers.find((tier) => tier._id === initialTierId) ?? null)
    : null;
  const [selectedTier, setSelectedTier] = useState<EventTicketCategoryApi | null>(
    /* A requested tier that has since closed still wins the selection, so the
       panel explains why it cannot be bought rather than silently swapping it. */
    requested ?? sellableTiers[0] ?? tiers[0] ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromoCode | null>(
    null,
  );
  const [promoError, setPromoError] = useState("");
  const [step, setStep] = useState<Step>("picking");
  const rootRef = useRef<HTMLDivElement>(null);

  /* On a phone this panel sits below the whole event page. Someone who pressed
     "Get tickets" on a landing page asked for checkout, not the top of an
     article, so bring it to them. Once, and only when they asked. */
  useEffect(() => {
    if (!requested) {
      return;
    }

    rootRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    /* Deliberately mount-only: re-running on selection changes would yank the
       page while someone is picking a different tier. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFree = !event.isPaid;
  const unitPrice = isFree
    ? 0
    : (selectedTier?.priceNaira ??
      event.currentTicketPriceNaira ??
      event.ticketPriceNaira);
  const availableAddOns = event.addOns ?? [];

  /* Filtered against what is still sellable: an add-on that sold out between
     render and click must not ride along in the payload. */
  const selectedAddOns = Object.entries(addOnSelection)
    .filter(([addOnId]) =>
      availableAddOns.some((addOn) => addOn._id === addOnId && !addOn.soldOut),
    )
    .map(([addOnId, picked]) => ({
      addOnId,
      variantName: picked.variantName,
      quantity: picked.quantity,
    }));

  const addOnsTotal = selectedAddOns.reduce((sum, picked) => {
    const addOn = availableAddOns.find((item) => item._id === picked.addOnId);

    return sum + Number(addOn?.priceNaira || 0) * picked.quantity;
  }, 0);

  /* Add-ons are charged whether or not the ticket itself is, so a free event
     with paid parking still shows a real number. */
  const subtotal = unitPrice * quantity + addOnsTotal;
  /* A waiting add-on code has nothing to come off yet, so it must not move
     the total: the order still costs what it costs until an add-on is in it. */
  const promoDiscount = appliedPromo?.needsAddOn
    ? 0
    : (appliedPromo?.discountNaira ?? 0);
  const buyerPaysFee = event.feeMode === "passed_to_attendee";
  const orderFeeKobo =
    (buyerPaysFee ? ticketFeeKobo : coveredTicketFeeKobo)(
      Math.round(unitPrice * 100),
      event.platformFeePercent,
    ) *
      quantity +
    selectedAddOns.reduce((sum, picked) => {
      const addOn = availableAddOns.find((item) => item._id === picked.addOnId);

      return (
        sum +
        addOnFeeKobo(
          Math.round(Number(addOn?.priceNaira || 0) * 100),
          event.platformFeePercent,
        ) *
          picked.quantity
      );
    }, 0);
  /* Added only when the organizer passes it on; otherwise it comes out of their share. */
  const veraFee = buyerPaysFee ? orderFeeKobo / 100 : 0;
  const total = Math.max(0, subtotal - promoDiscount) + veraFee;
  const payLines: PayLine[] = [
    {
      label: quantity > 1 ? `${quantity} tickets` : "Ticket",
      amountKobo: Math.round(unitPrice * quantity * 100),
    },
    ...(addOnsTotal > 0
      ? [{ label: "Extras", amountKobo: Math.round(addOnsTotal * 100) }]
      : []),
    ...(promoDiscount > 0
      ? [
          {
            label:
              appliedPromo?.appliesTo === "addons"
                ? "Add-on discount"
                : "Ticket discount",
            /* Money off can't be more than what it comes off. */
            amountKobo: -Math.round(Math.min(promoDiscount, subtotal) * 100),
          },
        ]
      : []),
    ...feeLines(
      Math.round(veraFee * 100),
      Math.round(total * 100),
      buyerPaysFee ? 0 : orderFeeKobo,
    ),
  ];
  /* What the basket costs decides whether this asks for money, not whether the
     ticket has a price. A free ticket with paid add-ons is charged for, and a
     code that clears a paid order is not — the server decides the same way. */
  const chargeable = total > 0;

  /* A code is priced against a specific order, so the order is passed in
     rather than read from state: the handlers below re-price with the values
     they are about to set, which state has not caught up with yet. */
  const pricePromoCode = async (
    code: string,
    order: { quantity: number; ticketCategoryId?: string },
  ) => {
    setPromoError("");

    try {
      const preview = await previewPromo.mutateAsync({
        code,
        quantity: order.quantity,
        ticketCategoryId: order.ticketCategoryId,
        addOns: selectedAddOns,
      });

      setAppliedPromo({
        code: preview.code,
        appliesTo: preview.appliesTo,
        discountNaira: preview.discountNaira,
        needsAddOn: preview.needsAddOn,
      });
    } catch (error) {
      setAppliedPromo(null);
      setPromoError(
        getApiErrorMessage(error, "That code could not be applied."),
      );
    }
  };

  /* Changing the order re-prices whatever code is on it: a ₦5,000-off code is
     worth something different against two tickets than against one, and a
     stale number here is a number the buyer would be charged differently. */
  const repriceAppliedPromo = (changed: {
    quantity?: number;
    ticketCategoryId?: string;
  }) => {
    if (!appliedPromo) {
      return;
    }

    void pricePromoCode(appliedPromo.code, {
      quantity: changed.quantity ?? quantity,
      ticketCategoryId: changed.ticketCategoryId ?? selectedTier?._id,
    });
  };
  const { purchasable, reason } = getEventPurchasability(event);
  const busy = step !== "picking" || initialize.isPending;

  const maxQuantity = Math.max(
    1,
    Math.min(MAX_PER_PURCHASE, event.remainingTickets || MAX_PER_PURCHASE),
  );

  const verifyWithRetry = async (ticketId: string, reference?: string) => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      try {
        await verify.mutateAsync({ ticketId, reference });
        toast.success(
          selectedAddOns.length
            ? `Ticket confirmed with ${selectedAddOns.length} add-on${
                selectedAddOns.length > 1 ? "s" : ""
              }. Open it to see where to collect them.`
            : "Ticket confirmed. It's in your account",
        );
        setStep("picking");
        router.push("/account/tickets");
        return;
      } catch {
        if (attempt === 7) {
          toast.error(
            "We couldn't confirm your payment yet. Check your tickets shortly. If you were charged, it will show up.",
          );
          setStep("picking");
          return;
        }

        await sleep(1300 + attempt * 400);
      }
    }
  };

  const startCheckout = async () => {
    try {
      const result = await pay({
        amountKobo: Math.round(total * 100),
        lines: payLines,
        start: (payWith) =>
          initialize.mutateAsync({
            quantity,
            ticketCategoryId: selectedTier?._id,
            addOns: selectedAddOns,
            /* A waiting code is not sent: the server would refuse the order
               rather than charge it, and the buyer has not chosen an add-on. */
            promoCode:
              appliedPromo && !appliedPromo.needsAddOn
                ? appliedPromo.code
                : undefined,
            payWith,
          }),
        payUrl: (started) => started.payment?.authorizationUrl,
        onWindowOpen: () => setStep("awaiting-payment"),
        onGiveUp: (started) => cancelOrder.mutate(started.ticket._id),
      });

      if (!result) {
        setStep("picking");
        return;
      }

      if (!result.requiresPayment) {
        toast.success("Ticket confirmed. It's in your account");
        router.push("/account/tickets");
        return;
      }

      setStep("verifying");
      await verifyWithRetry(result.ticket._id, result.payment?.reference);
    } catch (error) {
      setStep("picking");
      toast.error(
        getApiErrorMessage(error, "Couldn't start checkout. Please try again."),
      );
    }
  };

  const handleBuy = () => {
    if (!sessionQuery.data?.user) {
      openAuthModal({
        view: "sign-in",
        redirectTo: `/events/${event._id}`,
      });
      return;
    }

    void startCheckout();
  };

  if (step !== "picking") {
    return (
      <Card className="dark gap-0 rounded-[32px] border-0 bg-background py-0 text-foreground ring-0">
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <div className="text-sm font-semibold">
            {step === "awaiting-payment"
              ? "Finish paying in the other window"
              : "Confirming your payment"}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {step === "awaiting-payment"
              ? "This page updates as soon as you're done. Don't close it."
              : "This takes a few seconds. Don't close this page."}
          </p>
        </div>
        {payDialogs}
      </Card>
    );
  }

  return (
    /* The one dark thing on the page, so the eye ends here: the same ink panel as the app's ticket. */
    <Card ref={rootRef} id="buy" className="dark gap-0 overflow-hidden rounded-[32px] border-0 bg-background py-0 text-foreground ring-0">
      <div className="px-6 pt-6 pb-5">
        <span style={{ lineHeight: 1 }} className="block text-[30px] font-extrabold tracking-[-0.035em]">
          get your <span className="text-primary">ticket.</span>
        </span>
        <div className="mt-3 text-sm text-muted-foreground">Straight from the organizer</div>
        <div className="mt-0.5 text-[28px] font-bold tracking-[-0.02em] tabular-nums">
          {isFree ? "Free" : formatNairaAmount(unitPrice)}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {(event.remainingTickets ?? 0) > 0
            ? `${(event.remainingTickets ?? 0).toLocaleString("en-NG")} tickets left`
            : "Sold out"}
        </div>
      </div>

      {tiers.length > 0 ? (
        <>
          <hr className="border-border" />
          <div className="px-6 py-5">
            <span className="mb-2.5 block text-[13px] font-semibold">
              Choose a ticket
            </span>
            <div className="flex flex-col gap-2">
              {tiers.map((tier) => {
                const selected = selectedTier?._id === tier._id;
                const closed = tier.onSale === false;
                const opensAt = tier.availableFrom
                  ? new Date(tier.availableFrom)
                  : null;

                return (
                  <button
                    key={tier._id}
                    type="button"
                    aria-pressed={selected}
                    disabled={closed}
                    onClick={() => {
                      setSelectedTier(tier);
                      repriceAppliedPromo({ ticketCategoryId: tier._id });
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-md p-3 text-left transition-colors",
                      closed
                        ? "cursor-not-allowed opacity-55 shadow-[inset_0_0_0_1px_var(--border)]"
                        : selected
                          ? "cursor-pointer bg-accent shadow-[inset_0_0_0_2px_var(--primary)]"
                          : "cursor-pointer shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted/50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "shadow-[inset_0_0_0_1px_var(--border)]",
                      )}
                    >
                      {selected ? (
                        <Check className="h-2.5 w-2.5" strokeWidth={4} />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-[13px] font-semibold",
                          selected && "text-accent-foreground",
                        )}
                      >
                        {tier.name}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {closed && tier.availabilityState === "upcoming" && opensAt
                          ? `Opens ${new Intl.DateTimeFormat("en-NG", {
                              day: "numeric",
                              month: "short",
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            }).format(opensAt)}`
                          : closed
                            ? "No longer on sale"
                            : `${tier.quantity.toLocaleString("en-NG")} released`}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-[13px] font-semibold tabular-nums",
                        selected && "text-accent-foreground",
                      )}
                    >
                      {tier.priceNaira > 0
                        ? formatNairaAmount(tier.priceNaira)
                        : "Free"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}

      <hr className="border-border" />

      <div className="px-6 py-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">How many</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="One fewer ticket"
              disabled={quantity <= 1}
              onClick={() => {
                const next = Math.max(1, quantity - 1);
                setQuantity(next);
                repriceAppliedPromo({ quantity: next });
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-9 text-center text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="One more ticket"
              disabled={quantity >= maxQuantity}
              onClick={() => {
                const next = Math.min(maxQuantity, quantity + 1);
                setQuantity(next);
                repriceAppliedPromo({ quantity: next });
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!isFree ? (
          <div className="mt-4">
            <span className="mb-2 block text-[13px] font-semibold">
              Promo code
            </span>
            <PromoCodeField
              applied={appliedPromo}
              offers={availablePromoCodes.data ?? []}
              isApplying={previewPromo.isPending}
              error={promoError}
              onApply={(code) =>
                void pricePromoCode(code, {
                  quantity,
                  ticketCategoryId: selectedTier?._id,
                })
              }
              onRemove={() => {
                setAppliedPromo(null);
                setPromoError("");
              }}
              onErrorCleared={() => setPromoError("")}
            />
          </div>
        ) : null}

        {!isFree || chargeable ? (
          <>
            <div className="mt-3.5">
              <PriceLines lines={payLines} />
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-[13px] text-muted-foreground">Total</span>
              <span className="flex items-baseline gap-2">
                {promoDiscount > 0 ? (
                  <span className="text-[13px] text-muted-foreground line-through tabular-nums">
                    {formatKobo(Math.round((subtotal + veraFee) * 100))}
                  </span>
                ) : null}
                <span className="text-lg font-bold tracking-[-0.01em] tabular-nums">
                  {formatKobo(Math.round(total * 100))}
                </span>
              </span>
            </div>
          </>
        ) : null}
      </div>

      <div className="border-t border-border px-6 py-5">
        {!purchasable && reason ? (
          <p className="mb-2.5 text-center text-xs text-muted-foreground">
            {reason}
          </p>
        ) : null}

        <Button
          variant="ink"
          size="lg"
          className="w-full"
          disabled={
            !purchasable ||
            busy ||
            (tiers.length > 0 && sellableTiers.length === 0) ||
            selectedTier?.onSale === false
          }
          loading={initialize.isPending}
          onClick={handleBuy}
        >
          {!purchasable && (event.remainingTickets ?? 0) <= 0
            ? "Sold out"
            : chargeable
              ? `Pay ${formatKobo(Math.round(total * 100))}`
              : `Get ${quantity} ${quantity > 1 ? "tickets" : "ticket"}`}
        </Button>

        {!sessionQuery.data?.user ? (
          <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
            You&apos;ll be asked to sign in before checkout.
          </p>
        ) : (
          <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted-foreground">
            Buying from the organizer is always cheapest. Resale is for sold-out
            tiers.
          </p>
        )}
      </div>
      {payDialogs}
    </Card>
  );
};
