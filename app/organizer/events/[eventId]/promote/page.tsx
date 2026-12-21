"use client";

import BannerFace from "@/components/ads/banner-face";
import {
  useBannerPicker,
  type BannerPicture,
} from "@/components/ads/banner-picker";
import PromotedBadge from "@/components/ads/promoted-badge";
import SlotCalendar from "@/components/ads/slot-calendar";
import {
  ErrorState,
  Panel,
  PanelHeader,
} from "@/components/organizer/organizer-primitives";
import { usePay } from "@/components/payments/use-pay";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import EventPoster, { POSTER_TONES } from "@/components/vera/event-poster";
import {
  addDays,
  adDayLabel,
  adRunLabel,
  firstOpenStart,
  lagosDay,
  lagosToday,
} from "@/lib/ad-days";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { formatKobo } from "@/lib/format-currency";
import { useAdOptions, useMyAds, usePromote } from "@/lib/hooks/use-ads";
import {
  useOrganizerEvent,
  useVerifyEventFeature,
} from "@/lib/hooks/use-organizer";
import type { AdFormat, AdOptions, MyAd } from "@/lib/types/ads";
import type { OrganizerEventApi } from "@/lib/types/organizer";
import { cn } from "@/lib/utils";
import { Check, ImagePlus, Loader2, TriangleAlert } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { toast } from "sonner";

const FORMATS: Record<AdFormat, { title: string; description: string }> = {
  banner: {
    title: "Banner",
    description:
      "Your picture at the top of Home, for everyone on Vera. We check it before it shows.",
  },
  featured: {
    title: "Featured",
    description:
      "A place among the featured events, for people in your event's city.",
  },
};

const daysLabel = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

const Step = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div>
      <h3 className="text-[17px] font-bold tracking-[-0.01em]">{title}</h3>
      {hint ? (
        <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
    {children}
  </section>
);

const PromoteForm = ({
  event,
  options: firstOptions,
  renewing,
}: {
  event: OrganizerEventApi;
  options: AdOptions;
  /** An earlier ad being run again. */
  renewing?: MyAd;
}) => {
  const router = useRouter();
  const promote = usePromote(event._id);
  const verify = useVerifyEventFeature();
  const { pay, payDialogs } = usePay();

  const onSale = firstOptions.formats
    .filter((option) => option.onSale)
    .map((option) => option.format);
  const [formats, setFormats] = useState<AdFormat[]>(() => {
    const before =
      renewing?.formats.filter((format) => onSale.includes(format)) ?? [];
    return before.length
      ? before
      : onSale.includes("featured")
        ? ["featured"]
        : onSale.slice(0, 1);
  });
  const [days, setDays] = useState(() => {
    const lengths =
      firstOptions.formats[0]?.prices.map((price) => price.days) ?? [];
    /* An older ad may have run for a length that's no longer sold. */
    return renewing && lengths.includes(renewing.days) ? renewing.days : 7;
  });
  const [pickedStart, setPickedStart] = useState<string | null>(null);
  const [picture, setPicture] = useState<BannerPicture | null>(null);
  const [finishing, setFinishing] = useState(false);
  const { picker, open, uploading } = useBannerPicker(setPicture);

  const hasBanner = formats.includes("banner");
  /* An approved banner runs again as it is; a new picture is checked first. */
  const approvedBanner =
    renewing?.review === "approved" ? renewing.bannerUrl : null;
  const reusing = hasBanner && !picture && Boolean(approvedBanner);
  const bannerUrl = picture?.url ?? approvedBanner;

  const soonest = (format: AdFormat) =>
    firstOptions.formats.find((option) => option.format === format)?.firstDay ??
    lagosToday();
  const earliest = [
    hasBanner && !reusing ? soonest("banner") : soonest("featured"),
    renewing ? addDays(renewing.lastDay, 1) : "",
  ]
    .sort()
    .at(-1) as string;
  const optionsQuery = useAdOptions(lagosToday(), event._id);
  const options = optionsQuery.data ?? firstOptions;
  /* A series runs past its first date, so only a one-off has a known end here;
     v2 checks both. */
  const oneOff = !event.recurrence || event.recurrence.type === "none";
  const eventEnds = lagosDay(event.endsAt);
  const start =
    pickedStart && pickedStart > earliest
      ? pickedStart
      : firstOpenStart(options.formats, formats, days, earliest, oneOff ? eventEnds : undefined);
  const lastDay = addDays(start, days - 1);

  const optionFor = (format: AdFormat) =>
    options.formats.find((option) => option.format === format);
  const priceOf = (format: AdFormat, length: number) =>
    optionFor(format)?.prices.find((price) => price.days === length)
      ?.priceKobo ?? 0;
  const totalFor = (length: number) =>
    formats.reduce((sum, format) => sum + priceOf(format, length), 0);
  const total = totalFor(days);

  const pastEnd = (length: number) =>
    oneOff && addDays(start, length - 1) > eventEnds;

  const problems = formats.flatMap((format) => {
    const run = (optionFor(format)?.days ?? []).filter(
      (day) => day.day >= start && day.day <= lastDay,
    );
    const name = FORMATS[format].title;
    const booked = run.filter((day) => day.booked);
    const full = run.filter((day) => !day.booked && day.placesLeft <= 0);
    const mine = run.filter(
      (day) => !day.booked && day.placesLeft > 0 && day.yoursLeft <= 0,
    );
    return [
      booked.length
        ? `This event already has ${format === "banner" ? "a banner" : "a featured place"} on ${adDayLabel(booked[0].day)}${booked.length > 1 ? ` and ${booked.length - 1} more of those days` : ""}.`
        : "",
      full.length
        ? `${name} is sold out on ${full
            .slice(0, 3)
            .map((day) => adDayLabel(day.day))
            .join(", ")}${full.length > 3 ? " and more" : ""}.`
        : "",
      mine.length
        ? `You already have as many ${name.toLowerCase()} places as one organizer can on ${adDayLabel(mine[0].day)}.`
        : "",
    ].filter(Boolean);
  });
  if (pastEnd(days))
    problems.push(
      `Your event is over on ${adDayLabel(eventEnds)}. Pick a shorter run.`,
    );

  const fewest = Math.min(
    ...formats.map((format) =>
      Math.min(
        ...(optionFor(format)?.days ?? [])
          .filter((day) => day.day >= start && day.day <= lastDay)
          .map((day) => day.placesLeft),
      ),
    ),
  );
  const missingPicture = hasBanner && !bannerUrl;
  const live = event.status === "published";

  const toggle = (format: AdFormat) =>
    setFormats((current) =>
      current.includes(format)
        ? current.length > 1
          ? current.filter((item) => item !== format)
          : current
        : [...current, format],
    );

  const buy = async () => {
    try {
      const booking = await pay({
        amountKobo: total,
        start: (payWith) =>
          promote.mutateAsync({
            formats,
            firstDay: start,
            days,
            bannerUploadId: hasBanner ? picture?.uploadId : undefined,
            renewsId: reusing ? renewing?.id : undefined,
            payWith,
          }),
        payUrl: (started) => started.authorizationUrl,
      });
      if (!booking) return;

      let status = booking.status;
      if (status === "pending") {
        setFinishing(true);
        status = (await verify.mutateAsync(booking.id)).booking.status;
      }
      if (status !== "paid") {
        toast.message("We haven't seen the payment yet", {
          description: "If you paid, it goes ahead by itself once it lands.",
        });
      } else if (booking.review === "waiting") {
        toast.success("Paid. We'll check your banner before it starts.");
      } else {
        toast.success(
          `Paid. ${event.name} is promoted from ${adDayLabel(booking.firstDay)}.`,
        );
      }
      router.push("/organizer/ads");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't start the payment."));
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-9">
        <h2 className="text-4xl font-extrabold font-sans tracking-tighter">
          {renewing ? "keep it in front of" : "put it in front of"}{" "}
          <span className="text-primary">more people.</span>
        </h2>

        <Step
          title="Where it shows"
          hint={onSale.length > 1 ? "Pick one, or both." : undefined}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {onSale.map((format) => {
              const picked = formats.includes(format);
              return (
                <button
                  key={format}
                  type="button"
                  role="checkbox"
                  aria-checked={picked}
                  onClick={() => toggle(format)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-2 rounded-[24px] border-[1.5px] p-5 text-left transition-colors",
                    picked
                      ? "border-foreground"
                      : "border-border hover:border-foreground/50",
                  )}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-lg font-extrabold tracking-[-0.02em]">
                      {FORMATS[format].title}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full",
                        picked
                          ? "bg-foreground text-background"
                          : "border-[1.5px] border-border",
                      )}
                    >
                      {picked ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={4} />
                      ) : null}
                    </span>
                  </span>
                  <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
                    {FORMATS[format].description}
                  </span>
                  <span className="mt-auto pt-1 text-[15px] font-bold tabular-nums">
                    {formatKobo(priceOf(format, 1))} for a day
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step title="How long">
          <div
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5"
            role="radiogroup"
            aria-label="How long"
          >
            {(optionFor(formats[0])?.prices ?? []).map(({ days: length }) => {
              const picked = days === length;
              const saving = Math.round(
                (1 - totalFor(length) / (totalFor(1) * length)) * 100,
              );
              return (
                <button
                  key={length}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  disabled={pastEnd(length)}
                  onClick={() => setDays(length)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-0.5 rounded-[20px] border-[1.5px] px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    picked
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground",
                  )}
                >
                  <span className="text-[15px] font-bold">
                    {daysLabel(length)}
                  </span>
                  <span
                    className={cn(
                      "text-[13px] font-semibold tabular-nums",
                      !picked && "text-muted-foreground",
                    )}
                  >
                    {formatKobo(totalFor(length))}
                    {saving > 0 ? `, ${saving}% off` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step
          title="Pick your days"
          hint={
            hasBanner && !reusing
              ? "A new banner starts tomorrow at the soonest, so we have time to check it."
              : "Bought after 6pm, it starts the next day, so you get full days."
          }
        >
          <SlotCalendar
            options={options.formats}
            formats={formats}
            start={start}
            days={days}
            earliest={earliest}
            latest={oneOff ? eventEnds : undefined}
            onPick={setPickedStart}
          />
        </Step>

        {hasBanner ? (
          <Step
            title="Your banner"
            hint="Twice as wide as it's tall. Keep the words big: most people see it on a phone."
          >
            {picker}
            {reusing ? null : (
              <Accordion className="rounded-[20px] border-[1.5px] border-border px-5">
                <AccordionItem value="rules" className="border-0">
                  <AccordionTrigger>What we approve</AccordionTrigger>
                  <AccordionPanel>
                    <ul className="flex flex-col gap-2">
                      {options.guidelines.map((rule) => (
                        <li key={rule} className="flex gap-2.5">
                          <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </AccordionPanel>
                </AccordionItem>
              </Accordion>
            )}
            {bannerUrl ? (
              <div className="flex flex-col gap-3">
                <BannerFace
                  banner={{
                    eventId: event._id,
                    imageUrl: bannerUrl,
                    eventName: event.name,
                    startsAt: event.nextOccurrenceAt ?? event.startsAt,
                    venueName: null,
                    city: event.state ?? "",
                  }}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant="line"
                    loading={uploading}
                    onClick={open}
                  >
                    Use another picture
                  </Button>
                  <span className="text-[13px] text-muted-foreground">
                    {reusing
                      ? "Already approved, so it runs again straight away."
                      : "This is how people will see it."}
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={open}
                disabled={uploading}
                className="flex aspect-[2/1] w-full max-w-[560px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[28px] border-[1.5px] border-dashed border-border text-[15px] font-bold transition-colors hover:border-foreground disabled:cursor-wait"
              >
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
                {uploading ? "Uploading…" : "Add your picture"}
                <span className="text-[13px] font-normal text-muted-foreground">
                  At least 1,000 by 500 pixels
                </span>
              </button>
            )}
          </Step>
        ) : null}

        {formats.includes("featured") ? (
          <Step title="How featured looks">
            <div className="w-full max-w-[380px]">
              <EventPoster
                seed={event._id}
                title={event.name}
                imageUrl={event.imageUrl}
                className="aspect-[4/3.4] w-full"
                titleClassName="text-[clamp(28px,3vw,40px)]"
                badge={<PromotedBadge />}
              />
              <p className="mt-3 text-lg font-bold tracking-[-0.01em]">{event.name}</p>
            </div>
          </Step>
        ) : null}
      </div>

      <Panel className="w-full lg:sticky lg:top-6 lg:w-[380px] lg:shrink-0">
        <PanelHeader
          title={event.name}
          description={adRunLabel(start, lastDay)}
        />
        <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-4 sm:px-6">
          {formats.map((format) => (
            <div
              key={format}
              className="flex items-baseline justify-between gap-4 text-[15px]"
            >
              <span className="text-muted-foreground">
                {FORMATS[format].title}, {daysLabel(days)}
              </span>
              <span className="font-semibold tabular-nums">
                {formatKobo(priceOf(format, days))}
              </span>
            </div>
          ))}
          <div className="mt-1 flex items-baseline justify-between gap-4">
            <span className="text-[15px] font-bold">Total</span>
            <span className="text-[32px] font-extrabold tracking-[-0.035em] tabular-nums">
              {formatKobo(total)}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
          {problems.length ? (
            <div
              role="alert"
              className="flex flex-col gap-1.5 rounded-[18px] p-4 text-[13px] leading-relaxed font-semibold"
              style={{
                backgroundColor: POSTER_TONES.pink.bg,
                color: POSTER_TONES.pink.fg,
              }}
            >
              {problems.map((problem) => (
                <p key={problem} className="flex items-start gap-2">
                  <TriangleAlert
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  {problem}
                </p>
              ))}
            </div>
          ) : null}
          <Button
            variant="ink"
            size="lg"
            className="w-full"
            loading={promote.isPending || finishing}
            disabled={
              !live ||
              problems.length > 0 ||
              missingPicture ||
              optionsQuery.isPlaceholderData ||
              !total
            }
            onClick={() => void buy()}
          >
            Pay {formatKobo(total)}
          </Button>
          <p className="text-center text-[13px] leading-relaxed text-pretty text-muted-foreground">
            {!live
              ? "Publish this event before promoting it."
              : missingPicture
                ? "Add your banner's picture first."
                : hasBanner && !reusing
                  ? "If we can't run your banner, you can send another picture or get your money back."
                  : Number.isFinite(fewest) && fewest > 0 && fewest <= 3
                    ? `Only ${fewest} ${fewest === 1 ? "place" : "places"} left for these days.`
                    : "One payment. It stops by itself at the end."}
          </p>
        </div>
      </Panel>
      {payDialogs}
    </div>
  );
};

const PromotePage = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const renewId = useSearchParams().get("renew");
  const eventQuery = useOrganizerEvent(eventId);
  const optionsQuery = useAdOptions(lagosToday(), eventId);
  const myAdsQuery = useMyAds();
  const event = eventQuery.data?.event;
  const failed = [
    eventQuery,
    optionsQuery,
    ...(renewId ? [myAdsQuery] : []),
  ].find((query) => query.isError);

  if (failed) {
    return (
      <Panel>
        <ErrorState
          message={getApiErrorMessage(failed.error, "Couldn't load this page.")}
          onRetry={() => void failed.refetch()}
        />
      </Panel>
    );
  }
  if (!event || !optionsQuery.data || (renewId && !myAdsQuery.data)) {
    return <Skeleton className="h-[400px] w-full rounded-[28px]" />;
  }
  const renewing = myAdsQuery.data?.find(
    (ad) => ad.id === renewId && ad.eventId === eventId && ad.canRenew,
  );
  return (
    <PromoteForm
      key={renewing?.id ?? "new"}
      event={event}
      options={optionsQuery.data}
      renewing={renewing}
    />
  );
};

const PromotePageWithParams = () => (
  <Suspense fallback={<Skeleton className="h-[400px] w-full rounded-[28px]" />}>
    <PromotePage />
  </Suspense>
);

export default PromotePageWithParams;
