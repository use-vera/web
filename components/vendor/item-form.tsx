"use client";

import { AmountField } from "@/components/organizer/amount-field";
import {
  OrganizerField,
  OrganizerTextarea,
} from "@/components/organizer/organizer-field";
import {
  FieldError,
  IssueSummary,
  Panel,
  PanelHeader,
  SectionLabel,
  Switch,
} from "@/components/organizer/organizer-primitives";
import { PictureField } from "@/components/vendor/picture-field";
import Button from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useSaveItem } from "@/lib/hooks/use-vendors";
import type { ItemKind, VendorItem } from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const MAX_VARIANTS = 20;

const KINDS: { value: ItemKind; title: string; body: string }[] = [
  {
    value: "made_to_order",
    title: "Made to order",
    body: "Cooked, mixed or made when someone orders: food, drinks.",
  },
  {
    value: "ready_stock",
    title: "Ready to take",
    body: "Things you bring and hand over: clothes, art, products. You can count your stock.",
  },
  {
    value: "service",
    title: "A service",
    body: "Something you do for people there: braids, nails, portraits.",
  },
];

interface VariantDraft {
  key: string;
  name: string;
  stock: string; // digits, or empty for "not counted"
}

let nextKey = 0;
const draft = (name = "", stock = ""): VariantDraft => ({
  key: `v-${(nextKey += 1)}`,
  name,
  stock,
});

/* One option called "Standard" is how v2 stores an item without options. */
const isPlain = (item?: VendorItem) =>
  !item || (item.variants.length === 1 && item.variants[0].name === "Standard");

/** An item in the catalogue, new or being edited. */
export const ItemForm = ({
  item,
  onSaved,
}: {
  item?: VendorItem;
  onSaved: () => void;
}) => {
  const save = useSaveItem();
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? "made_to_order");
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [photoUrl, setPhotoUrl] = useState(item?.photoUrl ?? "");
  const [price, setPrice] = useState(item ? String(item.priceKobo / 100) : "");
  const [adultOnly, setAdultOnly] = useState(item?.adultOnly ?? false);
  const [hasOptions, setHasOptions] = useState(!isPlain(item));
  const plainStock =
    isPlain(item) && item?.variants[0]?.stock != null
      ? String(item.variants[0].stock)
      : "";
  const [stock, setStock] = useState(plainStock);
  const [variants, setVariants] = useState<VariantDraft[]>(
    !isPlain(item) && item
      ? item.variants.map((variant) =>
          draft(
            variant.name,
            variant.stock == null ? "" : String(variant.stock),
          ),
        )
      : [draft(), draft()],
  );
  const [tried, setTried] = useState(false);
  const counted = kind === "ready_stock";

  const priceKobo = Number(price || 0) * 100;
  const errors: Record<string, string> = {};
  if (!name.trim()) errors.name = "Give the item a name.";
  if (priceKobo < 10_000 || priceKobo > 100_000_000)
    errors.price = "Prices run from ₦100 to ₦1,000,000.";
  if (hasOptions) {
    const names = variants
      .map((variant) => variant.name.trim().toLowerCase())
      .filter(Boolean);
    if (names.length < 1)
      errors.variants = "Name at least one option, or switch options off.";
    else if (new Set(names).size !== names.length)
      errors.variants = "Each option needs its own name.";
  }
  const issues = Object.values(errors);

  const updateVariant = (key: string, patch: Partial<VariantDraft>) =>
    setVariants((current) =>
      current.map((variant) =>
        variant.key === key ? { ...variant, ...patch } : variant,
      ),
    );

  /* By name, as v2 matches them. */
  const stockBefore = (optionName: string) =>
    item?.variants.find((variant) => variant.name.toLowerCase() === optionName.trim().toLowerCase())?.stock;

  const stockOf = (digits: string) =>
    counted && digits !== "" ? Number(digits) : null;

  const submit = async () => {
    setTried(true);
    if (issues.length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    try {
      await save.mutateAsync({
        itemId: item?.id,
        input: {
          kind,
          name: name.trim(),
          description: description.trim(),
          photoUrl,
          priceKobo,
          adultOnly,
          sortOrder: item?.sortOrder,
          variants: hasOptions
            ? variants
                .filter((variant) => variant.name.trim())
                .map((variant) => ({
                  name: variant.name.trim(),
                  stock: stockOf(variant.stock),
                  stockWas: stockBefore(variant.name),
                }))
            : [{ name: "Standard", stock: stockOf(stock), stockWas: stockBefore("Standard") }],
        },
      });
      onSaved();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't save the item."));
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      {tried ? <IssueSummary messages={issues} /> : null}

      <Panel>
        <PanelHeader
          title="What kind of item?"
          description="It decides how people buy it from you at the event."
        />
        <div
          className="grid gap-3 border-t-[1.5px] border-border p-5 sm:grid-cols-3 sm:p-6"
          role="radiogroup"
          aria-label="Kind of item"
        >
          {KINDS.map((option) => {
            const selected = option.value === kind;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setKind(option.value)}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-1 rounded-[22px] border-[1.5px] p-4 text-left transition-colors",
                  selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground",
                )}
              >
                <span className="text-[15px] font-bold">{option.title}</span>
                <span
                  className={cn(
                    "text-[13px] leading-relaxed",
                    selected ? "opacity-80" : "text-muted-foreground",
                  )}
                >
                  {option.body}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="The item" />
        <div className="flex flex-col gap-5 border-t-[1.5px] border-border px-5 py-5 sm:flex-row sm:px-6">
          <div className="flex flex-col">
            <SectionLabel hint="People buy with their eyes.">
              Photo
            </SectionLabel>
            <PictureField
              value={photoUrl}
              onChange={setPhotoUrl}
              label="Add photo"
              className="w-40"
            />
          </div>
          <div className="grid flex-1 gap-5 sm:grid-cols-2">
            <label className="flex flex-col sm:col-span-2">
              <SectionLabel>Name</SectionLabel>
              <OrganizerField
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Beef suya"
                maxLength={80}
                aria-invalid={Boolean(tried && errors.name)}
              />
              <FieldError message={tried ? errors.name : undefined} />
            </label>
            <label className="flex flex-col sm:col-span-2">
              <SectionLabel hint="Optional.">Description</SectionLabel>
              <OrganizerTextarea
                rows={3}
                maxLength={400}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Thin-sliced, yaji-spiced, with onions and cabbage."
              />
            </label>
            <label className="flex flex-col">
              <SectionLabel hint="What a buyer pays you.">Price</SectionLabel>
              <AmountField
                prefix="₦"
                value={price}
                onValueChange={setPrice}
                placeholder="3,000"
                aria-invalid={Boolean(tried && errors.price)}
              />
              <FieldError message={tried ? errors.price : undefined} />
            </label>
            <div className="flex flex-col">
              <SectionLabel hint="Alcohol and anything else for adults only.">
                18 and over
              </SectionLabel>
              <div className="flex h-12 items-center gap-3">
                <Switch
                  checked={adultOnly}
                  onChange={setAdultOnly}
                  label="18 and over"
                />
                <span className="text-[15px]">
                  {adultOnly ? "Adults only" : "Anyone can buy"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="Options"
          description={
            counted
              ? "Sizes, colours or flavours, each with how many you're bringing."
              : "Sizes or flavours, like small and large."
          }
          action={
            <Switch
              checked={hasOptions}
              onChange={setHasOptions}
              label="This item has options"
            />
          }
        />
        <div className="border-t-[1.5px] border-border px-5 py-5 sm:px-6">
          {!hasOptions ? (
            counted ? (
              <label className="flex max-w-xs flex-col">
                <SectionLabel hint="Leave empty if you'd rather not count.">
                  How many you have
                </SectionLabel>
                <AmountField
                  value={stock}
                  onValueChange={setStock}
                  placeholder="20"
                />
              </label>
            ) : (
              <p className="text-[15px] text-muted-foreground">
                One version at one price. Switch options on for sizes or
                flavours.
              </p>
            )
          ) : (
            <div className="flex flex-col gap-3">
              {variants.map((variant, index) => (
                <div key={variant.key} className="flex items-center gap-2.5">
                  <OrganizerField
                    value={variant.name}
                    onChange={(event) =>
                      updateVariant(variant.key, { name: event.target.value })
                    }
                    placeholder={
                      index === 0
                        ? counted
                          ? "Medium"
                          : "Small"
                        : counted
                          ? "Large"
                          : "Large"
                    }
                    maxLength={40}
                    aria-label={`Option ${index + 1}`}
                    className="flex-1"
                  />
                  {counted ? (
                    <AmountField
                      value={variant.stock}
                      onValueChange={(digits) =>
                        updateVariant(variant.key, { stock: digits })
                      }
                      placeholder="Stock"
                      aria-label={`How many of option ${index + 1}`}
                      className="w-28"
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((current) =>
                        current.filter((item) => item.key !== variant.key),
                      )
                    }
                    disabled={variants.length === 1}
                    aria-label={`Remove option ${index + 1}`}
                    className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-border transition-colors hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <FieldError message={tried ? errors.variants : undefined} />
              {variants.length < MAX_VARIANTS ? (
                <button
                  type="button"
                  onClick={() =>
                    setVariants((current) => [...current, draft()])
                  }
                  className="flex h-11 w-fit cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-border px-4 text-sm font-semibold transition-colors hover:border-foreground"
                >
                  <Plus className="h-4 w-4" />
                  Add an option
                </button>
              ) : null}
            </div>
          )}
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button
          variant="ink"
          size="lg"
          onClick={submit}
          loading={save.isPending}
        >
          {item ? "Save changes" : "Add to catalogue"}
        </Button>
      </div>
    </div>
  );
};
