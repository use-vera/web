"use client";

import { PriceLines } from "@/components/payments/price-breakdown";
import { linesTotal } from "@/lib/pricing";
import { type PayQuestion } from "@/components/payments/use-pay";
import Button from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import Switch from "@/components/ui/switch";
import { formatKobo } from "@/lib/format-currency";
import { usePaymentOptions } from "@/lib/hooks/use-payment-options";
import { cardMeta, cardName, PAY_METHODS, type PayMethod, type PayWith } from "@/lib/types/payments";
import { cn } from "@/lib/utils";
import { Check, CreditCard, Hash, Landmark, Send, type LucideIcon } from "lucide-react";
import { useState } from "react";

const METHODS: Record<PayMethod, { title: string; meta: string; action: string; icon: LucideIcon }> = {
  card: { title: "New card", meta: "Visa, Mastercard or Verve", action: "card", icon: CreditCard },
  transfer: {
    title: "Bank transfer",
    meta: "Send to an account number made for this payment",
    action: "bank transfer",
    icon: Send,
  },
  bank: { title: "Pay from your bank", meta: "Approve it with your bank", action: "your bank", icon: Landmark },
  ussd: { title: "USSD", meta: "Dial a code, no internet needed", action: "USSD", icon: Hash },
};

const Choice = ({
  icon: Icon,
  title,
  meta,
  value,
  selected,
  disabled = false,
  onPick,
}: {
  icon: LucideIcon;
  title: string;
  meta: string;
  value: string;
  selected: boolean;
  disabled?: boolean;
  onPick: (value: string) => void;
}) => (
  <label
    className={cn(
      "flex min-h-16 items-center gap-3 rounded-[18px] border-[1.5px] px-4 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
      disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      selected ? "border-foreground" : "border-border",
      !selected && !disabled && "hover:border-foreground/50",
    )}
  >
    <input
      type="radio"
      name="pay-with"
      value={value}
      checked={selected}
      disabled={disabled}
      onChange={() => onPick(value)}
      className="sr-only"
    />
    <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-bold">{title}</span>
      <span className="block text-[13px] text-muted-foreground">{meta}</span>
    </span>
    {selected ? (
      <span
        aria-hidden="true"
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
      >
        <Check className="h-3 w-3" strokeWidth={4} />
      </span>
    ) : null}
  </label>
);

/** How would you like to pay? Saved cards first, then every other way. */
export const PayDialog = ({
  question,
  onAnswer,
}: {
  question: PayQuestion;
  onAnswer: (choice: PayWith | null) => void;
}) => {
  const optionsQuery = usePaymentOptions();
  const [picked, setPicked] = useState("");
  const [saveCard, setSaveCard] = useState(false);

  const options = optionsQuery.data;
  const cards = options?.cards ?? [];
  /* If the options won't load, every way to pay but a saved card still works. */
  const methods = options?.methods ?? (optionsQuery.isError ? PAY_METHODS : []);
  /* After a refusal, start on another way rather than the same card. */
  const firstCard = question.notice ? undefined : cards.find((item) => !item.expired);
  const selected = picked || (firstCard?.id ?? "card");
  const card = cards.find((item) => item.id === selected && !item.expired);
  const total = formatKobo(question.amountKobo);
  /* After a price change the old lines don't add up to the new total. */
  const itemised = linesTotal(question.lines) === question.amountKobo;

  const confirm = () => {
    if (card) {
      onAnswer({ cardId: card.id, amountKobo: question.amountKobo });
      return;
    }
    const method = selected as PayMethod;
    onAnswer(method === "card" ? { method, saveCard } : { method });
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onAnswer(null))}>
      <DialogContent
        showClose={false}
        className="max-w-md rounded-[28px] border-[1.5px] border-border bg-background"
      >
        <div className="flex flex-col gap-5 p-6">
          <div>
            <DialogTitle className="text-[28px] leading-tight font-extrabold tabular-nums">pay {total}.</DialogTitle>
            <p
              role={question.notice ? "alert" : undefined}
              className={cn(
                "mt-1.5 text-[15px] leading-relaxed text-pretty",
                question.notice ? "font-semibold" : "text-muted-foreground",
              )}
            >
              {question.notice || "How would you like to pay?"}
            </p>
          </div>

          {itemised ? <PriceLines lines={question.lines} /> : null}

          {optionsQuery.isLoading ? (
            <div className="flex flex-col gap-2" aria-busy="true">
              <Skeleton className="h-16 w-full rounded-[18px]" />
              <Skeleton className="h-16 w-full rounded-[18px]" />
              <Skeleton className="h-16 w-full rounded-[18px]" />
            </div>
          ) : (
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">How to pay</legend>
              {cards.map((item) => (
                <Choice
                  key={item.id}
                  icon={CreditCard}
                  title={cardName(item)}
                  meta={cardMeta(item)}
                  value={item.id}
                  selected={item.id === selected}
                  disabled={item.expired}
                  onPick={setPicked}
                />
              ))}
              {methods.map((method) => (
                <Choice
                  key={method}
                  icon={METHODS[method].icon}
                  title={METHODS[method].title}
                  meta={METHODS[method].meta}
                  value={method}
                  selected={method === selected}
                  onPick={setPicked}
                />
              ))}
            </fieldset>
          )}

          {selected === "card" && options?.canSaveCard ? (
            <label className="flex cursor-pointer items-center gap-4">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">Save this card</span>
                <span className="block text-[13px] leading-relaxed text-muted-foreground">
                  Pay in one click next time. Paystack keeps the number, not Vera. Remove it any time.
                </span>
              </span>
              <Switch checked={saveCard} onCheckedChange={setSaveCard} aria-label="Save this card" />
            </label>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button variant="ink" size="lg" className="w-full" disabled={optionsQuery.isLoading} onClick={confirm}>
              {card ? `Pay ${total}` : `Continue with ${METHODS[selected as PayMethod]?.action ?? "card"}`}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => onAnswer(null)}>
              Not now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
