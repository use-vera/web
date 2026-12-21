"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/organizer/organizer-primitives";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { usePaymentOptions, useRemoveCard } from "@/lib/hooks/use-payment-options";
import { cardMeta, cardName, type SavedCardApi } from "@/lib/types/payments";
import { WalletCards } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const SavedCardsPage = () => {
  const optionsQuery = usePaymentOptions();
  const removeCard = useRemoveCard();
  const [removing, setRemoving] = useState<SavedCardApi | null>(null);
  const cards = optionsQuery.data?.cards ?? [];

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await removeCard.mutateAsync(removing.id);
      toast.success(`${cardName(removing)} removed`);
      setRemoving(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't remove that card."));
    }
  };

  return (
    <section aria-label="Your saved cards" className="flex flex-col gap-6">
      <p className="text-[15px] text-muted-foreground">
        Pay in one click with these. Paystack keeps the card numbers; Vera never sees them.
      </p>

      <div className="overflow-hidden rounded-[28px] border-[1.5px] border-border">
        {optionsQuery.isLoading ? (
          <div className="p-5">
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        ) : optionsQuery.isError ? (
          <ErrorState message="Couldn't load your cards." onRetry={() => optionsQuery.refetch()} />
        ) : cards.length === 0 ? (
          <EmptyState
            icon={<WalletCards className="h-6 w-6" />}
            title="No saved cards."
            description="When you pay with a new card, turn on “Save this card” and it shows up here."
          />
        ) : (
          <ul>
            {cards.map((card) => (
              <li
                key={card.id}
                className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0 sm:px-6"
              >
                <WalletCards aria-hidden="true" className="h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-bold">{cardName(card)}</div>
                  <div className="text-[13px] text-muted-foreground">{cardMeta(card)}</div>
                </div>
                <Button
                  size="sm"
                  variant="line"
                  aria-label={`Remove ${cardName(card)}`}
                  onClick={() => setRemoving(card)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => (open ? undefined : setRemoving(null))}
        title={removing ? `Remove ${cardName(removing)}?` : "Remove card?"}
        description="You'll type it in again the next time you want to use it."
        confirmLabel="Remove card"
        cancelLabel="Keep it"
        loading={removeCard.isPending}
        onConfirm={() => void confirmRemove()}
      />
    </section>
  );
};

export default SavedCardsPage;
