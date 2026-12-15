"use client";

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
} from "@/components/organizer/organizer-primitives";
import { PhotosField, PictureField } from "@/components/vendor/picture-field";
import Button from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useSaveShop } from "@/lib/hooks/use-vendors";
import {
  VENDOR_CATEGORIES,
  type Vendor,
  type VendorCategory,
} from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const MAX_CATEGORIES = 4;
const MAX_PHOTOS = 8;

/** A vendor's shop details, for setting up and for editing later. */
export const ShopForm = ({
  vendor,
  submitLabel,
  onSaved,
}: {
  vendor?: Vendor;
  submitLabel: string;
  onSaved: () => void;
}) => {
  const save = useSaveShop();
  const [name, setName] = useState(vendor?.name ?? "");
  const [categories, setCategories] = useState<VendorCategory[]>(
    vendor?.categories ?? [],
  );
  const [city, setCity] = useState(vendor?.city ?? "");
  const [bio, setBio] = useState(vendor?.bio ?? "");
  const [instagram, setInstagram] = useState(vendor?.instagram ?? "");
  const [logoUrl, setLogoUrl] = useState(vendor?.logoUrl ?? "");
  const [photos, setPhotos] = useState<string[]>(vendor?.photos ?? []);
  const [tried, setTried] = useState(false);

  const handle = instagram.trim().replace(/^@/, "");
  const errors: Record<string, string> = {};
  if (name.trim().length < 2)
    errors.name = "Your shop's name, at least 2 letters.";
  if (categories.length === 0)
    errors.categories = "Pick at least one thing you sell.";
  if (handle.length > 30 || /[\s/?#]/.test(handle))
    errors.instagram = "Just the handle, like adaskitchen.";
  const issues = Object.values(errors);

  const toggleCategory = (category: VendorCategory) =>
    setCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : current.length < MAX_CATEGORIES
          ? [...current, category]
          : current,
    );

  const submit = async () => {
    setTried(true);
    if (issues.length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    try {
      await save.mutateAsync({
        name: name.trim(),
        categories,
        city: city.trim(),
        bio: bio.trim(),
        instagram: handle,
        logoUrl,
        photos,
      });
      onSaved();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't save your shop."));
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      {tried ? <IssueSummary messages={issues} /> : null}

      <Panel>
        <PanelHeader
          title="Your shop"
          description="What organisers see when they browse vendors."
        />
        <div className="flex flex-col gap-5 border-t-[1.5px] border-border px-5 py-5 sm:flex-row sm:px-6">
          <div className="flex flex-col">
            <SectionLabel hint="Square works best.">Logo</SectionLabel>
            <PictureField
              value={logoUrl}
              onChange={setLogoUrl}
              label="Add logo"
            />
          </div>
          <div className="grid flex-1 gap-5 sm:grid-cols-2">
            <label className="flex flex-col sm:col-span-2">
              <SectionLabel>Shop name</SectionLabel>
              <OrganizerField
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ada's Kitchen"
                maxLength={80}
                aria-invalid={Boolean(tried && errors.name)}
              />
              <FieldError message={tried ? errors.name : undefined} />
            </label>
            <label className="flex flex-col">
              <SectionLabel>City</SectionLabel>
              <OrganizerField
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Lagos"
                maxLength={60}
              />
            </label>
            <label className="flex flex-col">
              <SectionLabel hint="Optional.">Instagram</SectionLabel>
              <OrganizerField
                value={instagram}
                onChange={(event) => setInstagram(event.target.value)}
                placeholder="@adaskitchen"
                maxLength={31}
                aria-invalid={Boolean(tried && errors.instagram)}
              />
              <FieldError message={tried ? errors.instagram : undefined} />
            </label>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="What you sell"
          description={`Up to ${MAX_CATEGORIES}. Organisers filter vendors by these.`}
        />
        <div className="border-t-[1.5px] border-border px-5 py-5 sm:px-6">
          <div
            role="group"
            aria-label="What you sell"
            className="flex flex-wrap gap-2"
          >
            {VENDOR_CATEGORIES.map((category) => {
              const on = categories.includes(category.value);
              const full = !on && categories.length >= MAX_CATEGORIES;
              return (
                <button
                  key={category.value}
                  type="button"
                  aria-pressed={on}
                  disabled={full}
                  onClick={() => toggleCategory(category.value)}
                  className={cn(
                    "flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    on
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground",
                  )}
                >
                  {on ? <Check className="h-3.5 w-3.5" /> : null}
                  {category.label}
                </button>
              );
            })}
          </div>
          <FieldError message={tried ? errors.categories : undefined} />
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="About you"
          description="A few lines: what you're known for, how long you've been at it, what you bring."
        />
        <div className="border-t-[1.5px] border-border px-5 py-5 sm:px-6">
          <OrganizerTextarea
            rows={4}
            maxLength={600}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="Charcoal suya and peppered fish, grilled to order since 2019. We bring our own grills and gas."
            aria-label="About you"
          />
          <span className="mt-1.5 block text-right text-xs text-muted-foreground tabular-nums">
            {bio.length}/600
          </span>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="Photos"
          description={`Up to ${MAX_PHOTOS}: your stall set up, your best sellers, people queueing.`}
        />
        <div className="border-t-[1.5px] border-border px-5 py-5 sm:px-6">
          <PhotosField value={photos} onChange={setPhotos} max={MAX_PHOTOS} />
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button
          variant="ink"
          size="lg"
          onClick={submit}
          loading={save.isPending}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};
