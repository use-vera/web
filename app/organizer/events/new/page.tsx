"use client";

import { AmountField } from "@/components/organizer/amount-field";
import { CategoryPicker } from "@/components/organizer/category-picker";
import { LocationMap } from "@/components/location-map";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PromoCodeEditor } from "@/components/organizer/promo-code-editor";
import {
  AddOnEditor,
  parseVariantNames,
  resolveAddOnStock,
} from "@/components/organizer/add-on-editor";
import { ImageUpload } from "@/components/organizer/image-upload";
import {
  DEFAULT_LOCATION,
  LocationPicker,
} from "@/components/organizer/location-picker";
import {
  OrganizerField,
  OrganizerTextarea,
} from "@/components/organizer/organizer-field";
import { Eyebrow, FieldError, IssueSummary, SectionLabel, Switch, PANEL, SELECT_FIELD } from "@/components/organizer/organizer-primitives";
import Badge from "@/components/ui/badge";
import Button from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { formatNairaAmount, formatNairaCompact } from "@/lib/format-currency";
import { useCategories } from "@/lib/hooks/use-categories";
import { useCreateEvent } from "@/lib/hooks/use-organizer";
import { COUNTRIES, subdivisionLabel, subdivisionsFor } from "@/lib/countries";
import {
  capacityOf,
  draftToPayload,
  addOnGrossIfSoldOut,
  addOnLinesIfSoldOut,
  grossIfSoldOut,
  PLATFORM_FEE_PERCENT,
  getStepIssues,
  type EventDraft,
} from "@/lib/organizer-draft";
import { type EventTicketCategoryPayload } from "@/lib/types/organizer";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Plus,
  Repeat,
  Trash2,
  TriangleAlert,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const STEPS = ["Basics", "Where", "When", "Tickets", "Review"] as const;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** datetime-local wants local wall-clock, not an ISO instant. */
const todayLocal = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

const TIMEZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "America/New_York",
];

const emptyDraft = (): EventDraft => ({
  name: "",
  description: "",
  categoryIds: [],
  location: { ...DEFAULT_LOCATION },
  startsAt: "",
  endsAt: "",
  timezone: "Africa/Lagos",
  recurrenceType: "none",
  recurrenceInterval: 1,
  recurrenceDays: [],
  recurrenceEndsOn: "",
  isPaid: true,
  feeMode: "absorbed_by_organizer",
  addOns: [],
  promoCodes: [],
  tiers: [
    {
      name: "General admission",
      quantity: 100,
      priceNaira: 5000,
      availableFrom: "",
      availableUntil: "",
    },
  ],
  salesStartsAt: "",
  resaleEnabled: true,
  resaleAllowBids: true,
  resaleMaxMarkupPercent: 25,
  resaleBidWindowHours: 12,
});

const Select = ({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  options: string[];
  label: string;
}) => (
  <div className="relative">
    <select
      value={value}
      aria-label={label}
      onChange={(input) => onChange(input.target.value)}
      className={SELECT_FIELD}
    >
      <option value="">Select…</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
  </div>
);

const NewEventPage = () => {
  const router = useRouter();
  const createEvent = useCreateEvent();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<EventDraft>(emptyDraft);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showIssues, setShowIssues] = useState(false);

  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const isDirty =
    draft.name.trim() !== "" ||
    draft.description.trim() !== "" ||
    draft.location.address.trim() !== "" ||
    Boolean(draft.imageUrl) ||
    draft.startsAt !== "" ||
    draft.endsAt !== "";

  const capacity = useMemo(() => capacityOf(draft), [draft]);
  const gross = useMemo(() => grossIfSoldOut(draft), [draft]);
  const fee = Math.round((gross * PLATFORM_FEE_PERCENT) / 100);

  const addOnLines = useMemo(() => addOnLinesIfSoldOut(draft), [draft]);
  const addOnGross = useMemo(() => addOnGrossIfSoldOut(draft), [draft]);
  const addOnFee = Math.round((addOnGross * PLATFORM_FEE_PERCENT) / 100);
  const addOnUnits = addOnLines.reduce((sum, line) => sum + line.units, 0);
  const leadPrice = Number(draft.tiers[0]?.priceNaira) || 0;
  const feeOnLead = Math.round((leadPrice * PLATFORM_FEE_PERCENT) / 100);
  /* Issues are computed continuously, but only shown once the organizer has
     tried to move on. Nagging about an empty field they have not reached
     yet is noise, not help. */
  const issues = useMemo(() => getStepIssues(draft, step), [draft, step]);
  const stepValid = issues.length === 0;
  const issueFor = (field: string) =>
    showIssues
      ? issues.find((issue) => issue.field === field)?.message
      : undefined;

  const categoriesQuery = useCategories();
  const selectedCategoryNames = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .filter((category) => draft.categoryIds.includes(category._id))
        .map((category) => category.name),
    [categoriesQuery.data, draft.categoryIds],
  );

  const cheapestTier = useMemo(
    () =>
      draft.tiers.reduce(
        (lowest, tier) => Math.min(lowest, Number(tier.priceNaira) || 0),
        Number.POSITIVE_INFINITY,
      ),
    [draft.tiers],
  );

  const dateTime = (value: string) =>
    value
      ? new Intl.DateTimeFormat("en-NG", {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(new Date(value))
      : "Not set";

  const startLabel = dateTime(draft.startsAt);
  const endLabel = dateTime(draft.endsAt);

  const repeatSummary =
    draft.recurrenceType === "none"
      ? "One-off"
      : draft.recurrenceType === "weekly"
        ? `Weekly on ${[...draft.recurrenceDays]
            .sort((a, b) => a - b)
            .map((day) => WEEKDAYS[day])
            .join(", ")}`
        : "Monthly";

  /* Things that are legal but usually mistakes. Surfaced before publish
     rather than discovered after tickets are on sale. */
  const warnings = useMemo(() => {
    const found: string[] = [];

    if (!draft.imageUrl) {
      found.push("No cover image. Events with one get noticeably more views.");
    }

    if (!draft.description.trim()) {
      found.push("No description yet.");
    }

    if (draft.categoryIds.length === 0) {
      found.push("No categories picked, so it will be harder to discover.");
    }

    if (draft.tiers.some((tier) => tier.availableFrom || tier.availableUntil)) {
      const staggered = draft.tiers.filter((tier) => tier.availableFrom).length;

      if (staggered === draft.tiers.length && draft.tiers.length > 1) {
        found.push(
          "Every tier opens later. None is on sale the moment you publish.",
        );
      }
    }

    if (capacity > 0 && capacity < 10) {
      found.push(`Capacity is only ${capacity}. Check your tier quantities.`);
    }

    return found;
  }, [draft, capacity]);

  const hasEarlyTier = draft.tiers.some((tier) => Boolean(tier.availableFrom));

  /**
   * Creates the early-bird pattern already filled in. A smaller, cheaper
   * batch that stops selling before the event. Seeing it built is a faster
   * explanation than any label, and every value stays editable.
   */
  const addEarlyBirdTier = () => {
    const lead = draft.tiers[0];
    const leadPriceNaira = Number(lead?.priceNaira) || 0;
    const leadQuantity = Number(lead?.quantity) || 0;

    /* Closes a week before doors, or leaves it open if there is no date yet. */
    const closesAt = draft.startsAt
      ? (() => {
          const date = new Date(draft.startsAt);
          date.setDate(date.getDate() - 7);
          const pad = (value: number) => String(value).padStart(2, "0");

          return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
            date.getDate(),
          )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
        })()
      : "";

    setDraft((current) => ({
      ...current,
      tiers: [
        {
          name: "Early bird",
          quantity: Math.max(1, Math.round(leadQuantity * 0.25)) || 50,
          priceNaira: leadPriceNaira ? Math.round(leadPriceNaira * 0.8) : 0,
          availableFrom: todayLocal(),
          availableUntil: closesAt,
        },
        ...current.tiers,
      ],
    }));
  };

  const updateTier = (
    index: number,
    patch: Partial<EventTicketCategoryPayload>,
  ) =>
    setDraft((current) => ({
      ...current,
      tiers: current.tiers.map((tier, tierIndex) =>
        tierIndex === index ? { ...tier, ...patch } : tier,
      ),
    }));

  const submit = async (status: "draft" | "published") => {
    /* Publishing runs the whole form, not just the current step. A problem
       left behind on step 2 would otherwise only surface as a server error. */
    if (status === "published") {
      const allIssues = [0, 1, 2, 3].flatMap((index) =>
        getStepIssues(draft, index),
      );

      if (allIssues.length > 0) {
        setShowIssues(true);
        toast.error(allIssues.map((issue) => issue.message).join("\n"));
        return;
      }
    }

    try {
      const created = await createEvent.mutateAsync(
        draftToPayload(draft, status),
      );
      if (status === "published") {
        toast.success("Event published", {
          action: { label: "Promote it", onClick: () => router.push(`/organizer/events/${created._id}/promote`) },
        });
      } else {
        toast.success("Draft saved");
      }
      router.push(`/organizer/events/${created._id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't create the event"));
    }
  };

  const subdivisions = subdivisionsFor(draft.location.country);

  return (
    <div className="flex min-h-screen flex-col">
      <ConfirmDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title="Leave without saving?"
        description={
          <>
            This event has not been created yet, so everything you have filled
            in will be lost. The location,{" "}
            {draft.tiers.length === 1
              ? "your ticket tier"
              : `all ${draft.tiers.length} ticket tiers`}
            {draft.imageUrl ? ", the cover image" : ""}. Save it as a draft
            instead to come back to it later.
          </>
        }
        confirmLabel="Discard this event"
        cancelLabel="Keep editing"
        onConfirm={() => router.push("/organizer/events")}
      />

      <header className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-border bg-background px-[clamp(16px,3vw,40px)] py-4 lg:top-0">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            aria-label="Leave without saving"
            onClick={() =>
              isDirty ? setConfirmLeave(true) : router.push("/organizer/events")
            }
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-border text-foreground transition-colors hover:border-foreground"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <div className="text-base font-bold">
              {draft.name.trim() || "New event"}
            </div>
            <div className="text-[13px] text-muted-foreground">
              Step {step + 1} of {STEPS.length} &middot; {STEPS[step]}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              className="h-11"
              onClick={() => {
                setShowIssues(false);
                setStep((current) => current - 1);
              }}
            >
              Back
            </Button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <Button
              variant="ink"
              size="sm"
              className="h-11 px-5"
              onClick={() => {
                if (!stepValid) {
                  setShowIssues(true);
                  return;
                }

                setShowIssues(false);
                setStep((current) => current + 1);
              }}
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                variant="line"
                className="h-11 px-5"
                loading={createEvent.isPending}
                onClick={() => submit("draft")}
              >
                Save draft
              </Button>
              <Button
                size="sm"
                variant="ink"
                className="h-11 px-5"
                loading={createEvent.isPending}
                onClick={() => submit("published")}
              >
                Publish
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="w-full border-b-[1.5px] border-border px-[clamp(16px,3vw,40px)] py-3 lg:sticky lg:top-[78px] lg:w-[280px] lg:shrink-0 lg:self-start lg:border-b-0 lg:py-8 lg:pr-4">
          {/* Horizontal on a phone so the form starts near the top; the next
              step peeks past the edge so the row reads as scrollable. */}
          <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
            {STEPS.map((label, index) => {
              const done = index < step;
              const now = index === step;

              return (
                <button
                  key={label}
                  type="button"
                  disabled={index > step}
                  onClick={() => setStep(index)}
                  className={cn(
                    "flex h-11 shrink-0 items-center gap-2.5 rounded-full px-3 text-left transition-colors lg:w-full lg:shrink lg:gap-3",
                    now && "bg-secondary",
                    index > step ? "cursor-default" : "cursor-pointer",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      done && "bg-primary text-primary-foreground",
                      now && "bg-foreground text-background",
                      !done &&
                        !now &&
                        "border-[1.5px] border-border text-muted-foreground",
                    )}
                  >
                    {done ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-sm",
                      now || done
                        ? "font-semibold text-foreground"
                        : "font-medium text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6 px-[clamp(16px,3vw,40px)] py-8 lg:flex-row lg:pl-4">
          <div className="w-full min-w-0 lg:max-w-[700px] lg:flex-1">
            <IssueSummary
              messages={showIssues ? issues.map((issue) => issue.message) : []}
            />
            {step === 0 ? (
              <>
                <h2 style={{ lineHeight: 0.95 }} className="text-[clamp(32px,3.6vw,48px)] font-extrabold tracking-[-0.045em]">
                  the basics.
                </h2>
                <p className="mt-3 mb-7 text-[15px] text-muted-foreground">
                  What it is called, what it looks like, and where it belongs.
                </p>

                <div className="flex flex-col gap-5">
                  <label className="block">
                    <SectionLabel>Event name</SectionLabel>
                    <OrganizerField
                      value={draft.name}
                      onChange={(input) => set("name", input.target.value)}
                      placeholder="Afrobeats Night Lagos"
                      maxLength={140}
                      aria-invalid={Boolean(issueFor("name"))}
                    />
                    <FieldError message={issueFor("name")} />
                  </label>

                  <div>
                    <SectionLabel hint="Landscape images look best, this is the first thing people see.">
                      Cover image
                    </SectionLabel>
                    <ImageUpload
                      value={draft.imageUrl}
                      onChange={(url) => set("imageUrl", url)}
                    />
                  </div>

                  <label className="block">
                    <SectionLabel
                      hint={`${draft.description.length} of 1200 characters`}
                    >
                      Description
                    </SectionLabel>
                    <OrganizerTextarea
                      value={draft.description}
                      onChange={(input) =>
                        set("description", input.target.value)
                      }
                      rows={5}
                      maxLength={1200}
                      placeholder="Who is playing, what the day looks like, anything people should turn up knowing."
                    />
                  </label>

                  <div>
                    <SectionLabel hint="Helps the right people find it. Pick up to ten.">
                      Categories
                    </SectionLabel>
                    <CategoryPicker
                      value={draft.categoryIds}
                      onChange={(next) => set("categoryIds", next)}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <h2 style={{ lineHeight: 0.95 }} className="text-[clamp(32px,3.6vw,48px)] font-extrabold tracking-[-0.045em]">
                  where it happens.
                </h2>
                <p className="mt-3 mb-7 text-[15px] text-muted-foreground">
                  Search a venue, use your location, or drop a pin on the map.
                </p>

                <LocationPicker
                  value={draft.location}
                  onChange={(next) => set("location", next)}
                />

                <div className="mt-5 flex flex-col gap-5">
                  <label className="block">
                    <SectionLabel hint="What attendees will read on the ticket.">
                      Address
                    </SectionLabel>
                    <OrganizerField
                      value={draft.location.address}
                      onChange={(input) =>
                        set("location", {
                          ...draft.location,
                          address: input.target.value,
                        })
                      }
                      placeholder="Muri Okunola Park, Victoria Island"
                      maxLength={300}
                      aria-invalid={Boolean(issueFor("address"))}
                    />
                    <FieldError
                      message={issueFor("address") ?? issueFor("location")}
                    />
                  </label>

                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex-1">
                      <SectionLabel>Country</SectionLabel>
                      <Select
                        label="Country"
                        value={draft.location.country}
                        onChange={(next) =>
                          set("location", {
                            ...draft.location,
                            country: next,
                            /* The old subdivision belongs to the old country. */
                            state: "",
                          })
                        }
                        options={[...COUNTRIES]}
                      />
                    </div>
                    <div className="flex-1">
                      <SectionLabel>
                        {subdivisionLabel(draft.location.country)}
                      </SectionLabel>
                      {subdivisions ? (
                        <Select
                          label={subdivisionLabel(draft.location.country)}
                          value={draft.location.state}
                          onChange={(next) =>
                            set("location", { ...draft.location, state: next })
                          }
                          options={subdivisions}
                        />
                      ) : (
                        <OrganizerField
                          value={draft.location.state}
                          onChange={(input) =>
                            set("location", {
                              ...draft.location,
                              state: input.target.value,
                            })
                          }
                          placeholder={subdivisionLabel(draft.location.country)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <h2 style={{ lineHeight: 0.95 }} className="text-[clamp(32px,3.6vw,48px)] font-extrabold tracking-[-0.045em]">
                  when it happens.
                </h2>
                <p className="mt-3 mb-7 text-[15px] text-muted-foreground">
                  Doors open, doors close, and whether it happens again.
                </p>

                <div className="flex flex-col gap-4 sm:flex-row">
                  <label className="flex-1">
                    <SectionLabel>Starts</SectionLabel>
                    <OrganizerField
                      type="datetime-local"
                      value={draft.startsAt}
                      onChange={(input) => set("startsAt", input.target.value)}
                      aria-invalid={Boolean(issueFor("startsAt"))}
                    />
                    <FieldError message={issueFor("startsAt")} />
                  </label>
                  <label className="flex-1">
                    <SectionLabel>Ends</SectionLabel>
                    <OrganizerField
                      type="datetime-local"
                      value={draft.endsAt}
                      onChange={(input) => set("endsAt", input.target.value)}
                      aria-invalid={Boolean(issueFor("endsAt"))}
                    />
                    <FieldError message={issueFor("endsAt")} />
                  </label>
                </div>

                <div className="mt-5 max-w-[320px]">
                  <SectionLabel hint="Times above are read in this zone.">
                    Timezone
                  </SectionLabel>
                  <Select
                    label="Timezone"
                    value={draft.timezone}
                    onChange={(next) => set("timezone", next)}
                    options={TIMEZONES}
                  />
                </div>

                <div className="mt-7">
                  <SectionLabel>Does it repeat?</SectionLabel>
                  <div className="inline-flex flex-wrap gap-2">
                    {[
                      { value: "none" as const, label: "One-off" },
                      { value: "weekly" as const, label: "Weekly" },
                      { value: "monthly-day" as const, label: "Monthly" },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => set("recurrenceType", option.value)}
                        className={cn(
                          "inline-flex h-11 cursor-pointer items-center rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors",
                          draft.recurrenceType === option.value
                            ? "border-foreground bg-foreground text-background"
                            : "border-border text-foreground hover:border-foreground",
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {draft.recurrenceType === "weekly" ? (
                  <div className="mt-5">
                    <SectionLabel>Which days?</SectionLabel>
                    <div className="flex gap-2">
                      {WEEKDAYS.map((day, index) => {
                        const selected = draft.recurrenceDays.includes(index);

                        return (
                          <button
                            key={day}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              set(
                                "recurrenceDays",
                                selected
                                  ? draft.recurrenceDays.filter(
                                      (d) => d !== index,
                                    )
                                  : [...draft.recurrenceDays, index],
                              )
                            }
                            className={cn(
                              "h-11 w-12 cursor-pointer rounded-full text-sm font-semibold transition-colors",
                              selected
                                ? "bg-foreground text-background"
                                : "border-[1.5px] border-border text-foreground hover:border-foreground",
                            )}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                    <FieldError message={issueFor("recurrenceDays")} />
                  </div>
                ) : null}

                {draft.recurrenceType !== "none" ? (
                  <div className="mt-5 max-w-[320px]">
                    <SectionLabel hint="Leave blank to repeat indefinitely.">
                      Stop repeating on
                    </SectionLabel>
                    <OrganizerField
                      type="date"
                      value={draft.recurrenceEndsOn}
                      onChange={(input) =>
                        set("recurrenceEndsOn", input.target.value)
                      }
                    />
                  </div>
                ) : null}
              </>
            ) : null}

            {step === 3 ? (
              <>
                <h2 style={{ lineHeight: 0.95 }} className="text-[clamp(32px,3.6vw,48px)] font-extrabold tracking-[-0.045em]">
                  tickets &amp; pricing.
                </h2>
                <p className="mt-3 mb-7 text-[15px] text-muted-foreground">
                  Set what people pay and what lands in your wallet.
                </p>

                <div className="mb-6 inline-flex flex-wrap gap-2">
                  {[
                    { paid: false, label: "Free entry" },
                    { paid: true, label: "Paid tickets" },
                  ].map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => set("isPaid", option.paid)}
                      className={cn(
                        "inline-flex h-11 cursor-pointer items-center rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors",
                        draft.isPaid === option.paid
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-foreground hover:border-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[13px] font-semibold">
                    Ticket tiers
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {capacity.toLocaleString("en-NG")} tickets &middot;{" "}
                    {draft.tiers.length} of 12
                  </span>
                </div>
                <p className="mb-2.5 text-xs leading-relaxed text-muted-foreground">
                  Each tier can go on sale at its own time. That is how you run
                  an early bird or a presale. Price it lower or higher than the
                  main ticket; that part is up to you.
                </p>

                <div className="flex flex-col gap-2">
                  {/* Column headings so "100" and "5,000" are never ambiguous. */}
                  <div className="hidden gap-3 px-4 sm:flex">
                    <span className="flex-1 text-[13px] font-semibold text-muted-foreground">
                      Tier name
                    </span>
                    <span className="w-[100px] shrink-0 text-right text-[13px] font-semibold text-muted-foreground">
                      Tickets
                    </span>
                    {draft.isPaid ? (
                      <span className="w-[120px] shrink-0 text-right text-[13px] font-semibold text-muted-foreground">
                        Price (₦)
                      </span>
                    ) : null}
                    {draft.tiers.length > 1 ? (
                      <span className="w-6 shrink-0" />
                    ) : null}
                  </div>

                  {draft.tiers.map((tier, index) => (
                    <Card
                      key={index}
                      className="flex-col items-stretch gap-2.5 px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3"
                    >
                      <label className="flex items-center gap-3 sm:contents">
                        <span className="w-24 shrink-0 text-xs font-semibold text-muted-foreground sm:hidden">
                          Tier name
                        </span>
                        <OrganizerField
                          value={tier.name}
                          onChange={(input) =>
                            updateTier(index, { name: input.target.value })
                          }
                          placeholder="General admission"
                          aria-label={`Tier ${index + 1} name`}
                          className="h-10 min-w-0 flex-1"
                          maxLength={60}
                          aria-invalid={Boolean(issueFor(`tier.${index}.name`))}
                        />
                      </label>

                      <label className="flex items-center gap-3 sm:contents">
                        <span className="w-24 shrink-0 text-xs font-semibold text-muted-foreground sm:hidden">
                          Tickets
                        </span>
                        <AmountField
                          value={tier.quantity}
                          onValueChange={(digits) =>
                            updateTier(index, { quantity: Number(digits) || 0 })
                          }
                          aria-label={`Tier ${index + 1} number of tickets`}
                          className="h-10 w-full text-right sm:w-[100px] sm:shrink-0"
                        />
                      </label>

                      {draft.isPaid ? (
                        <label className="flex items-center gap-3 sm:contents">
                          <span className="w-24 shrink-0 text-xs font-semibold text-muted-foreground sm:hidden">
                            Price (₦)
                          </span>
                          <AmountField
                            value={tier.priceNaira ?? 0}
                            onValueChange={(digits) =>
                              updateTier(index, {
                                priceNaira: Number(digits) || 0,
                              })
                            }
                            aria-label={`Tier ${index + 1} price in naira`}
                            className="h-10 w-full text-right sm:w-[120px] sm:shrink-0"
                          />
                        </label>
                      ) : null}

                      {draft.tiers.length > 1 ? (
                        <button
                          type="button"
                          aria-label={`Remove ${tier.name || "tier"}`}
                          onClick={() =>
                            setDraft((current) => ({
                              ...current,
                              tiers: current.tiers.filter(
                                (_, tierIndex) => tierIndex !== index,
                              ),
                            }))
                          }
                          className="shrink-0 cursor-pointer self-end p-1 text-muted-foreground transition-colors hover:text-destructive sm:self-auto"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : null}

                      {/* A tier that opens or closes on its own schedule is
                          what "early bird" and "presale" both really are. */}
                      <div className="w-full border-t border-border pt-3 sm:hidden" />
                      <div className="flex w-full flex-col gap-2.5 sm:mt-2.5 sm:w-full sm:border-t sm:border-border sm:pt-3">
                        {tier.availableFrom || tier.availableUntil ? (
                          <div className="flex flex-col gap-2.5">
                            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                              <Zap className="h-3 w-3" />
                              Sells on its own schedule
                            </span>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                              <label className="flex-1">
                                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                                  On sale from
                                </span>
                                <OrganizerField
                                  type="datetime-local"
                                  value={tier.availableFrom ?? ""}
                                  onChange={(input) =>
                                    updateTier(index, {
                                      availableFrom: input.target.value,
                                    })
                                  }
                                  className="h-10"
                                />
                              </label>
                              <label className="flex-1">
                                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                                  Until
                                </span>
                                <OrganizerField
                                  type="datetime-local"
                                  value={tier.availableUntil ?? ""}
                                  onChange={(input) =>
                                    updateTier(index, {
                                      availableUntil: input.target.value,
                                    })
                                  }
                                  className="h-10"
                                  aria-invalid={Boolean(
                                    issueFor(`tier.${index}.availableUntil`),
                                  )}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  updateTier(index, {
                                    availableFrom: "",
                                    availableUntil: "",
                                  })
                                }
                                className="h-10 shrink-0 cursor-pointer text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                              >
                                Always on sale
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateTier(index, {
                                /* Opens now, closes when the organizer says. */
                                availableFrom:
                                  draft.salesStartsAt || todayLocal(),
                                availableUntil: "",
                              })
                            }
                            className="w-fit cursor-pointer text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                          >
                            + Sell this tier early or for a limited time
                          </button>
                        )}
                        <FieldError
                          message={issueFor(`tier.${index}.availableUntil`)}
                        />
                      </div>
                    </Card>
                  ))}
                </div>

                {draft.tiers.length < 12 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          tiers: [
                            ...current.tiers,
                            {
                              name: "",
                              quantity: 100,
                              priceNaira: 0,
                              availableFrom: "",
                              availableUntil: "",
                            },
                          ],
                        }))
                      }
                    >
                      <Plus className="h-4 w-4" />
                      Add a tier
                    </Button>

                    {!hasEarlyTier ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={addEarlyBirdTier}
                      >
                        <Zap className="h-4 w-4" />
                        Add an early-bird tier
                      </Button>
                    ) : null}
                  </div>
                ) : null}

                {draft.isPaid && leadPrice > 0 ? (
                  <>
                    <div className="mt-7">
                      <SectionLabel
                        hint={`Priced on ${draft.tiers[0]?.name || "your first tier"}, ${formatNairaAmount(leadPrice)}.`}
                      >
                        Who covers the {PLATFORM_FEE_PERCENT}% Vera fee?
                      </SectionLabel>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      {[
                        {
                          mode: "absorbed_by_organizer" as const,
                          title: "I cover it",
                          rows: [
                            ["Attendee pays", formatNairaAmount(leadPrice)],
                            ["Vera fee", `−${formatNairaAmount(feeOnLead)}`],
                            [
                              "You receive",
                              formatNairaAmount(leadPrice - feeOnLead),
                              true,
                            ],
                          ],
                          foot: "Cleaner pricing. The number on the flyer is the number they pay.",
                        },
                        {
                          mode: "passed_to_attendee" as const,
                          title: "Attendee covers it",
                          rows: [
                            [
                              "Attendee pays",
                              formatNairaAmount(leadPrice + feeOnLead),
                            ],
                            ["Vera fee", `−${formatNairaAmount(feeOnLead)}`],
                            ["You receive", formatNairaAmount(leadPrice), true],
                          ],
                          foot: "You keep the full face value, but checkout shows a higher total.",
                        },
                      ].map((option) => {
                        const selected = draft.feeMode === option.mode;

                        return (
                          <button
                            key={option.mode}
                            type="button"
                            onClick={() => set("feeMode", option.mode)}
                            className={cn(
                              "flex-1 cursor-pointer rounded-[20px] border-[1.5px] p-4 text-left transition-colors",
                              selected
                                ? "border-foreground bg-secondary"
                                : "border-border hover:border-foreground",
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                                  selected
                                    ? "bg-foreground text-background"
                                    : "border-[1.5px] border-border",
                                )}
                              >
                                {selected ? (
                                  <Check
                                    className="h-2.5 w-2.5"
                                    strokeWidth={4}
                                  />
                                ) : null}
                              </span>
                              <span
                                className={cn(
                                  "text-[15px] font-bold",
                                )}
                              >
                                {option.title}
                              </span>
                            </span>
                            <span className="mt-3.5 flex flex-col gap-[7px]">
                              {option.rows.map(([key, value, strong]) => (
                                <span
                                  key={String(key)}
                                  className={cn(
                                    "flex justify-between text-[13px]",
                                    strong
                                      ? "font-semibold"
                                      : selected
                                        ? "text-accent-foreground/80"
                                        : "text-muted-foreground",
                                  )}
                                >
                                  <span>{key}</span>
                                  <span className="tabular-nums">{value}</span>
                                </span>
                              ))}
                            </span>
                            <hr className="ticket-perforation my-3" />
                            <span
                              className={cn(
                                "block text-xs leading-relaxed text-pretty",
                                selected
                                  ? "text-accent-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {option.foot}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-7">
                      <SectionLabel hint="Leave blank to sell from the moment you publish.">
                        When tickets go on sale
                      </SectionLabel>
                      <OrganizerField
                        type="datetime-local"
                        value={draft.salesStartsAt}
                        onChange={(input) =>
                          set("salesStartsAt", input.target.value)
                        }
                        className="max-w-[320px]"
                      />
                    </div>

                    <div className="mt-7">
                      <SectionLabel hint="Optional. Parking, dinner, merch — anything collected at the event.">
                        Add-ons
                      </SectionLabel>
                      <p className="mb-2.5 text-xs leading-relaxed text-muted-foreground">
                        Extras people buy alongside a ticket. Each keeps its own
                        stock, and how it is collected decides which of your
                        staff sees it at the door.
                      </p>
                      <AddOnEditor
                        drafts={draft.addOns ?? []}
                        onChange={(next) => set("addOns", next)}
                        capacity={capacity}
                      />
                    </div>

                    <div className="mt-7">
                      <SectionLabel hint="Optional. You can also add these later from the event's Promo codes tab.">
                        Promo codes
                      </SectionLabel>
                      <p className="mb-2.5 text-xs leading-relaxed text-muted-foreground">
                        Money off, for people you choose to give it to. A
                        discount comes out of what you keep &mdash; Vera&apos;s
                        fee is still worked out on the full price.
                      </p>
                      <PromoCodeEditor
                        drafts={draft.promoCodes ?? []}
                        onChange={(next) => set("promoCodes", next)}
                      />
                    </div>

                    <Card className={cn(PANEL, "mt-3 gap-0 py-0")}>
                      <div className="flex items-center justify-between px-4 py-3.5">
                        <div>
                          <span className="block text-sm font-semibold">
                            Allow resale
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            Vera reissues a fresh QR, so the old one dies.
                          </span>
                        </div>
                        <Switch
                          checked={draft.resaleEnabled}
                          onChange={(next) => set("resaleEnabled", next)}
                          label="Allow resale"
                        />
                      </div>
                      {draft.resaleEnabled ? (
                        <>
                          <hr className="ticket-perforation" />
                          <div className="flex flex-col gap-3.5 px-4 py-4">
                            <label className="flex items-center justify-between gap-4">
                              <span className="text-[13px] text-muted-foreground">
                                Price ceiling above face value
                              </span>
                              <span className="flex items-center gap-2">
                                <OrganizerField
                                  value={String(draft.resaleMaxMarkupPercent)}
                                  onChange={(input) =>
                                    set(
                                      "resaleMaxMarkupPercent",
                                      Math.min(
                                        100,
                                        Math.max(
                                          0,
                                          Number(input.target.value) || 0,
                                        ),
                                      ),
                                    )
                                  }
                                  inputMode="numeric"
                                  aria-label="Maximum resale markup percent"
                                  className="h-10 w-20 text-right tabular-nums"
                                />
                                <span className="text-[13px] font-semibold">
                                  %
                                </span>
                              </span>
                            </label>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[13px] text-muted-foreground">
                                Accept bids
                              </span>
                              <Switch
                                checked={draft.resaleAllowBids}
                                onChange={(next) =>
                                  set("resaleAllowBids", next)
                                }
                                label="Accept resale bids"
                              />
                            </div>
                          </div>
                        </>
                      ) : null}
                    </Card>
                  </>
                ) : null}
              </>
            ) : null}

            {step === 4 ? (
              <>
                <h2 style={{ lineHeight: 0.95 }} className="text-[clamp(32px,3.6vw,48px)] font-extrabold tracking-[-0.045em]">
                  review &amp; publish.
                </h2>
                <p className="mt-3 mb-7 text-[15px] text-muted-foreground">
                  Everything you have set, the way attendees will meet it.
                  Publish puts it on sale straight away.
                </p>

                {/* How the event card reads in the feed */}
                <Card className={cn(PANEL, "gap-0 overflow-hidden py-0")}>
                  {draft.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cloudinaryVariant(draft.imageUrl, "card")}
                      alt=""
                      className="h-[220px] w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-[120px] items-center justify-center bg-secondary text-xs text-muted-foreground">
                      No cover image. It will show a placeholder in the feed
                    </div>
                  )}
                  <div className="px-5 py-4 sm:px-6 sm:py-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-bold tracking-[-0.01em]">
                        {draft.name || "Untitled event"}
                      </span>
                      {draft.isPaid ? (
                        <Badge>from {formatNairaAmount(cheapestTier)}</Badge>
                      ) : (
                        <Badge variant="solid">Free</Badge>
                      )}
                      {draft.recurrenceType !== "none" ? (
                        <Badge variant="outline">
                          <Repeat className="h-3 w-3" />
                          {repeatSummary}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {startLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {[draft.location.address, draft.location.state]
                          .filter(Boolean)
                          .join(", ") || "No address set"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {capacity.toLocaleString("en-NG")} capacity
                      </span>
                    </div>

                    {draft.description ? (
                      <p className="mt-3.5 text-[13px] leading-relaxed text-pretty text-muted-foreground">
                        {draft.description}
                      </p>
                    ) : (
                      <p className="mt-3.5 text-[13px] text-muted-foreground italic">
                        No description yet. Events with one sell better.
                      </p>
                    )}

                    {selectedCategoryNames.length > 0 ? (
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {selectedCategoryNames.map((name) => (
                          <Badge key={name} variant="outline">
                            {name}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </Card>

                {/* Where, on the map, with the real check-in radius */}
                <div className="mt-3.5">
                  <SectionLabel
                    hint={`Anyone scanning in has to be within ${draft.location.geofenceRadiusMeters}m of this pin.`}
                  >
                    Where it happens
                  </SectionLabel>
                  <LocationMap
                    latitude={draft.location.latitude}
                    longitude={draft.location.longitude}
                    radiusMeters={draft.location.geofenceRadiusMeters}
                    interactive={false}
                    className="h-[240px]"
                  />
                  <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {draft.location.latitude.toFixed(5)},{" "}
                    {draft.location.longitude.toFixed(5)}
                    {draft.location.eventCenterId
                      ? " · linked to a known venue"
                      : ""}
                  </p>
                </div>

                {/* Every tier, priced out */}
                <div className="mt-5">
                  <SectionLabel>Tickets</SectionLabel>
                  <Card className={cn(PANEL, "gap-0 py-0")}>
                    {draft.tiers.map((tier, index) => (
                      <div key={index}>
                        {index > 0 ? (
                          <hr className="ticket-perforation" />
                        ) : null}
                        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5">
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-semibold">
                              {tier.name || "Untitled tier"}
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                              {Number(tier.quantity).toLocaleString("en-NG")}{" "}
                              available
                              {tier.availableUntil
                                ? ` · until ${new Intl.DateTimeFormat("en-NG", {
                                    day: "numeric",
                                    month: "short",
                                  }).format(new Date(tier.availableUntil))}`
                                : ""}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-[13px] font-semibold tabular-nums">
                              {draft.isPaid
                                ? formatNairaAmount(
                                    Number(tier.priceNaira) || 0,
                                  )
                                : "Free"}
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                              {formatNairaCompact(
                                (Number(tier.quantity) || 0) *
                                  (draft.isPaid
                                    ? Number(tier.priceNaira) || 0
                                    : 0),
                              )}{" "}
                              if it sells out
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </Card>
                </div>

                {(draft.addOns ?? []).length > 0 ? (
                  <div className="mt-5">
                    <SectionLabel hint="Sold alongside a ticket, collected at the event.">
                      Add-ons
                    </SectionLabel>
                    <Card className={cn(PANEL, "gap-0 py-0")}>
                      {(draft.addOns ?? []).map((addOn, index) => {
                        const options = parseVariantNames(addOn.variantNames);
                        const stock = options.length
                          ? `${options.length} options`
                          : `${Number(resolveAddOnStock(addOn, capacity)) || 0} in stock`;

                        return (
                          <div key={index}>
                            {index > 0 ? (
                              <hr className="ticket-perforation" />
                            ) : null}
                            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5">
                              <div className="min-w-0">
                                <div className="truncate text-[13px] font-semibold">
                                  {addOn.name || "Untitled add-on"}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {addOn.redemption === "door"
                                    ? "At the door"
                                    : addOn.redemption === "desk"
                                      ? "Collect at a desk"
                                      : "Nothing to collect"}{" "}
                                  &middot; {stock}
                                </div>
                              </div>
                              <div className="shrink-0 text-[13px] font-semibold tabular-nums">
                                {formatNairaAmount(
                                  Number(addOn.priceNaira) || 0,
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </Card>
                  </div>
                ) : null}

                {(draft.promoCodes ?? []).length > 0 ? (
                  <div className="mt-5">
                    <SectionLabel hint="A discount comes out of what you keep.">
                      Promo codes
                    </SectionLabel>
                    <Card className={cn(PANEL, "gap-0 py-0")}>
                      {(draft.promoCodes ?? []).map((promo, index) => (
                        <div key={index}>
                          {index > 0 ? (
                            <hr className="ticket-perforation" />
                          ) : null}
                          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-bold">
                                  {promo.code.toUpperCase() || "NO CODE"}
                                </span>
                                {promo.isPublic ? (
                                  <Badge variant="outline">Listed</Badge>
                                ) : null}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {promo.name || "Unnamed"} &middot;{" "}
                                {promo.appliesTo === "addons"
                                  ? "off add-ons"
                                  : "off the ticket"}
                                {Number(promo.maxUses) > 0
                                  ? ` · ${Number(promo.maxUses).toLocaleString("en-NG")} uses`
                                  : " · no limit"}
                              </div>
                            </div>
                            <div className="shrink-0 text-[13px] font-semibold tabular-nums">
                              {promo.discountType === "percent"
                                ? `${Number(promo.discountValue) || 0}% off`
                                : `${formatNairaAmount(Number(promo.discountValue) || 0)} off`}
                            </div>
                          </div>
                        </div>
                      ))}
                    </Card>
                  </div>
                ) : null}

                {/* The settings that are easy to get wrong */}
                <div className="mt-5">
                  <SectionLabel>Everything else</SectionLabel>
                  <Card className={cn(PANEL, "gap-0 py-0")}>
                    {[
                      ["Ends", endLabel],
                      ["Timezone", draft.timezone],
                      ["Repeats", repeatSummary],
                      [
                        "Fee",
                        draft.isPaid
                          ? draft.feeMode === "absorbed_by_organizer"
                            ? `You cover the ${PLATFORM_FEE_PERCENT}%`
                            : `Attendees cover the ${PLATFORM_FEE_PERCENT}%`
                          : "No fee on free events",
                      ],
                      [
                        "Sales open",
                        draft.salesStartsAt
                          ? new Intl.DateTimeFormat("en-NG", {
                              day: "numeric",
                              month: "short",
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            }).format(new Date(draft.salesStartsAt))
                          : "As soon as it is published",
                      ],
                      [
                        "Early access",
                        hasEarlyTier
                          ? `${draft.tiers.filter((tier) => tier.availableFrom).length} of ${draft.tiers.length} tiers sell on their own schedule`
                          : "All tiers go on sale together",
                      ],
                      [
                        "Resale",
                        draft.resaleEnabled
                          ? `Allowed up to +${draft.resaleMaxMarkupPercent}%${draft.resaleAllowBids ? ", bids on" : ", bids off"}`
                          : "Not allowed",
                      ],
                      [
                        "Check-in radius",
                        `${draft.location.geofenceRadiusMeters}m`,
                      ],
                    ].map(([key, value], index) => (
                      <div key={String(key)}>
                        {index > 0 ? (
                          <hr className="ticket-perforation" />
                        ) : null}
                        <div className="flex items-baseline justify-between gap-6 px-4 py-2.5 sm:px-5 sm:py-3">
                          <span className="shrink-0 text-[13px] text-muted-foreground">
                            {key}
                          </span>
                          <span className="min-w-0 text-right text-[13px] font-semibold">
                            {value || "-"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </Card>
                </div>

                {warnings.length > 0 ? (
                  <div className="mt-5 rounded-[18px] bg-secondary p-4">
                    <span className="flex items-center gap-2 text-[13px] font-semibold">
                      <TriangleAlert className="h-4 w-4 text-muted-foreground" />
                      Worth a look before you publish
                    </span>
                    <ul className="mt-2.5 flex flex-col gap-1.5">
                      {warnings.map((warning) => (
                        <li
                          key={warning}
                          className="text-[13px] text-muted-foreground"
                        >
                          {warning}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>

          {step === 3 || step === 4 ? (
            <div className="w-full lg:sticky lg:top-[110px] lg:w-[320px] lg:shrink-0 lg:self-start">
              <Card className={cn(PANEL, "gap-0 py-0")}>
                <div className="px-4 py-4">
                  <Eyebrow>If it sells out</Eyebrow>
                  <div className="mt-1.5 text-[36px] leading-none font-extrabold tracking-[-0.045em] tabular-nums">
                    {formatNairaCompact(gross)}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {capacity.toLocaleString("en-NG")} tickets across{" "}
                    {draft.tiers.length}{" "}
                    {draft.tiers.length === 1 ? "tier" : "tiers"}
                  </div>
                </div>
                <hr className="ticket-perforation" />
                <div className="flex flex-col gap-2.5 px-4 py-4">
                  {draft.tiers.map((tier, index) => (
                    <div
                      key={index}
                      className="flex justify-between text-[13px]"
                    >
                      <span className="min-w-0 truncate text-muted-foreground">
                        {tier.name || "Untitled"} &times; {tier.quantity}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatNairaCompact(
                          (Number(tier.quantity) || 0) *
                            (draft.isPaid ? Number(tier.priceNaira) || 0 : 0),
                        )}
                      </span>
                    </div>
                  ))}
                  {draft.isPaid ? (
                    <div className="flex justify-between text-[13px]">
                      <span className="text-muted-foreground">
                        Vera fee ({PLATFORM_FEE_PERCENT}%)
                      </span>
                      <span className="font-semibold tabular-nums">
                        −{formatNairaCompact(fee)}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div className="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
                  <span className="text-[13px] font-semibold">
                    Lands in your wallet
                  </span>
                  <span className="text-[15px] font-bold tabular-nums">
                    {formatNairaCompact(gross - fee)}
                  </span>
                </div>
              </Card>

              {/* Add-ons get their own card rather than a line in the one
                  above: they are priced, capped and sold separately, and on a
                  free event they are the only thing here that earns. */}
              {addOnLines.length > 0 ? (
                <Card className={cn(PANEL, "mt-3.5 gap-0 py-0")}>
                  <div className="px-4 py-4">
                    <Eyebrow>If add-ons sell out</Eyebrow>
                    <div className="mt-1.5 text-[36px] leading-none font-extrabold tracking-[-0.045em] tabular-nums">
                      {formatNairaCompact(addOnGross)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {addOnUnits.toLocaleString("en-NG")} sold across{" "}
                      {addOnLines.length}{" "}
                      {addOnLines.length === 1 ? "add-on" : "add-ons"}
                    </div>
                  </div>
                  <hr className="ticket-perforation" />
                  <div className="flex flex-col gap-2.5 px-4 py-4">
                    {addOnLines.map((line) => (
                      <div
                        key={line.name}
                        className="flex justify-between text-[13px]"
                      >
                        <span className="min-w-0 truncate text-muted-foreground">
                          {line.name} &times; {line.units}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {formatNairaCompact(line.grossNaira)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between text-[13px]">
                      <span className="text-muted-foreground">
                        Vera fee ({PLATFORM_FEE_PERCENT}%)
                      </span>
                      <span className="font-semibold tabular-nums">
                        &minus;{formatNairaCompact(addOnFee)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
                    <span className="text-[13px] font-semibold">
                      Lands in your wallet
                    </span>
                    <span className="text-[15px] font-bold tabular-nums">
                      {formatNairaCompact(addOnGross - addOnFee)}
                    </span>
                  </div>
                </Card>
              ) : null}

              {/* The number the organizer actually came for. Only worth
                  saying once both halves exist to be added up. */}
              {addOnLines.length > 0 ? (
                <div className="mt-3.5 flex items-baseline justify-between px-1">
                  <span className="text-[13px] font-semibold">
                    Everything, sold out
                  </span>
                  <span className="text-[15px] font-bold tabular-nums">
                    {formatNairaCompact(gross + addOnGross - fee - addOnFee)}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default NewEventPage;
