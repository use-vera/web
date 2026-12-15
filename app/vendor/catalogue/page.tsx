"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  DESK,
  EmptyState,
  PageHeader,
  Panel,
} from "@/components/organizer/organizer-primitives";
import { LinkButton, naira } from "@/components/organizer/vendors/vendor-ui";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useMyShop, useRemoveItem } from "@/lib/hooks/use-vendors";
import {
  ITEM_KIND_LABELS,
  type ItemKind,
  type VendorItem,
} from "@/lib/types/vendors";
import { ImageOff, Pencil, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

const KIND_ORDER: ItemKind[] = ["made_to_order", "ready_stock", "service"];

/* The options in a line, with stock where it's counted. */
const optionsLine = (item: VendorItem) => {
  if (item.variants.length === 1 && item.variants[0].name === "Standard") {
    const stock = item.variants[0].stock;
    return stock == null ? "" : stock === 0 ? "Sold out" : `${stock} left`;
  }
  return item.variants
    .map((variant) =>
      variant.stock == null
        ? variant.name
        : `${variant.name}, ${variant.stock === 0 ? "sold out" : `${variant.stock} left`}`,
    )
    .join(" · ");
};

const CataloguePage = () => {
  const shop = useMyShop();
  const remove = useRemoveItem();
  const [removing, setRemoving] = useState<VendorItem | null>(null);
  const items = shop.data?.items ?? [];
  const groups = KIND_ORDER.map((kind) => ({
    kind,
    items: items.filter((item) => item.kind === kind),
  })).filter((group) => group.items.length);

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.id);
      toast.success(`${removing.name} removed`);
      setRemoving(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't remove that item."));
    }
  };

  return (
    <div className={DESK}>
      <PageHeader
        lead="your"
        accent="catalogue."
        description="Everything you sell. Organisers see it on your profile, and it's what you'll sell from at events."
        actions={
          items.length ? (
            <LinkButton size="sm" href="/vendor/catalogue/new">
              <Plus className="h-4 w-4" />
              Add item
            </LinkButton>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-6 pb-12">
        {items.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title="nothing here yet"
              description="Add each thing you sell with a photo and a price. Organisers look at this before inviting you."
              action={
                <LinkButton href="/vendor/catalogue/new">
                  Add your first item
                </LinkButton>
              }
            />
          </Panel>
        ) : (
          groups.map((group) => (
            <section key={group.kind} className="flex flex-col gap-3">
              <h2 className="text-[13px] font-semibold text-muted-foreground">
                {ITEM_KIND_LABELS[group.kind]}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((item) => {
                  const photo =
                    cloudinaryVariant(item.photoUrl, "card") || item.photoUrl;
                  const options = optionsLine(item);
                  return (
                    <li
                      key={item.id}
                      className="relative flex flex-col overflow-hidden rounded-[28px] border-[1.5px] border-border transition-colors hover:border-foreground"
                    >
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt=""
                          className="aspect-[4/3] w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-foreground/[0.04] text-[13px] font-semibold text-muted-foreground">
                          <ImageOff className="h-5 w-5" />
                          No photo yet
                        </div>
                      )}
                      <div className="flex flex-1 flex-col gap-1 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <Link
                            href={`/vendor/catalogue/${item.id}`}
                            className="text-[15px] font-bold after:absolute after:inset-0"
                          >
                            {item.name}
                          </Link>
                          <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                            {naira(item.priceKobo)}
                          </span>
                        </div>
                        {options ? (
                          <p className="text-[13px] text-muted-foreground">
                            {options}
                          </p>
                        ) : null}
                        {item.adultOnly ? (
                          <p className="text-[13px] font-semibold text-muted-foreground">
                            18 and over
                          </p>
                        ) : null}
                        <div className="relative z-10 mt-3 flex gap-2">
                          <LinkButton
                            variant="line"
                            size="sm"
                            href={`/vendor/catalogue/${item.id}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </LinkButton>
                          <button
                            type="button"
                            onClick={() => setRemoving(item)}
                            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => (!open ? setRemoving(null) : undefined)}
        title={`Remove ${removing?.name ?? "this item"}?`}
        description="It comes off your catalogue and your profile. You can add it again any time."
        confirmLabel="Remove item"
        cancelLabel="Keep it"
        onConfirm={confirmRemove}
        loading={remove.isPending}
      />
    </div>
  );
};

export default CataloguePage;
