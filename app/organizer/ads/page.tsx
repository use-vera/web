"use client";

import {
  DESK,
  EmptyState,
  ErrorState,
  FilterPills,
  PageHeader,
  Panel,
  StatStrip,
} from "@/components/organizer/organizer-primitives";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  POSTER_TONES,
  toneFor,
} from "@/components/vera/event-poster";
import { adDayLabel, adRunLabel } from "@/lib/ad-days";
import { AdStatePill, adMetrics, count, formatsLabel } from "@/components/ads/ad-parts";
import RefusedBanner from "@/components/ads/refused-banner";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { formatKobo } from "@/lib/format-currency";
import {
  useMyAds,
} from "@/lib/hooks/use-ads";
import type { AdResults, MyAd } from "@/lib/types/ads";
import { Megaphone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Image from "next/image";

const isOver = (ad: MyAd) =>
  ["ended", "refunding", "refunded"].includes(ad.state);

const Result = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="min-w-0">
    <dt className="text-[13px] text-muted-foreground">{label}</dt>
    <dd className="truncate text-xl font-extrabold tracking-[-0.02em] tabular-nums">{value}</dd>
  </div>
);

const AdCard = ({ ad }: { ad: MyAd }) => {
  const picture = ad.bannerUrl ?? cloudinaryVariant(ad.eventImageUrl, "card");
  const shown = ad.state === "live" || ad.state === "ended";
  return (
    <Panel>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <span
            className="block aspect-[2/1] w-32 shrink-0 overflow-hidden rounded-[16px]"
            style={{ backgroundColor: POSTER_TONES[toneFor(ad.eventId)].bg }}
          >
            {picture ? (
              <Image
                src={picture}
                alt={ad?.eventName}
                className="h-full w-full object-cover"
                width={128}
                height={64}
              />
            ) : null}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <Link
              href={`/organizer/ads/${ad.id}`}
              className="block truncate text-xl font-extrabold tracking-[-0.02em] hover:text-primary"
            >
              {ad.eventName}
            </Link>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {formatsLabel(ad)} · {adRunLabel(ad.firstDay, ad.lastDay)} ·{" "}
              {formatKobo(ad.amountKobo)}
            </p>
          </div>
          <AdStatePill state={ad.state} />
        </div>

        {ad.review === "refused" && !ad.refundState ? (
          <RefusedBanner ad={ad} />
        ) : null}
        {ad.review === "waiting" && !ad.refundState && ad.state !== "paying" ? (
          <p className="text-[15px] text-muted-foreground">
            We check every banner before it shows. You&apos;ll hear from us
            before {adDayLabel(ad.firstDay)}.
          </p>
        ) : null}
        {ad.refundState ? (
          <p className="text-[15px] text-muted-foreground">
            {formatKobo(ad.refundKobo)} for the banner{" "}
            {ad.refundState === "sent"
              ? "has been sent back to you."
              : "is on its way back to you."}
          </p>
        ) : null}

        {shown ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 sm:grid-cols-3 lg:grid-cols-5">
            {adMetrics(ad).map((metric) => (
              <Result key={metric.label} label={metric.label} value={metric.value} />
            ))}
          </dl>
        ) : null}

        {shown || ad.canRenew || ad.state === "paying" ? (
        <div className="flex flex-wrap gap-2.5">
          {shown ? (
            <Link href={`/organizer/ads/${ad.id}`} className={buttonVariants({ variant: "ink", size: "sm" })}>
              See insights
            </Link>
          ) : null}
          {ad.state === "paying" || ad.canRenew ? (
            <Link
              href={`/organizer/events/${ad.eventId}/promote${ad.canRenew ? `?renew=${ad.id}` : ""}`}
              className={buttonVariants({ variant: "line", size: "sm" })}
            >
              {ad.state === "paying" ? "Try paying again" : ad.state === "live" ? "Extend" : "Renew"}
            </Link>
          ) : null}
        </div>
        ) : null}
      </div>
    </Panel>
  );
};

const AdsPage = () => {
  const adsQuery = useMyAds();
  const [show, setShow] = useState<"now" | "over">("now");
  const ads = adsQuery.data ?? [];
  const items = ads.filter((ad) => isOver(ad) === (show === "over"));
  const sum = (of: (ad: MyAd) => number) =>
    ads.reduce((total, ad) => total + of(ad), 0);
  const totals: AdResults = {
    views: sum((ad) => ad.views),
    clicks: sum((ad) => ad.clicks),
    visits: sum((ad) => ad.visits),
    purchases: sum((ad) => ad.purchases),
    ticketsSold: sum((ad) => ad.ticketsSold),
    salesKobo: sum((ad) => ad.salesKobo),
  };

  return (
    <div className={DESK}>
      <PageHeader
        lead="your"
        accent="promotions."
        description="How your banners and featured events are doing."
        actions={
          <Link
            href="/organizer/events"
            className={buttonVariants({ variant: "ink", size: "sm" })}
          >
            Promote an event
          </Link>
        }
      />

      {adsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-[28px]" />
      ) : adsQuery.isError ? (
        <Panel>
          <ErrorState
            message={getApiErrorMessage(
              adsQuery.error,
              "Couldn't load your promotions.",
            )}
            onRetry={() => void adsQuery.refetch()}
          />
        </Panel>
      ) : !ads.length ? (
        <Panel>
          <EmptyState
            icon={<Megaphone className="h-6 w-6" />}
            title="Nothing promoted yet"
            description="Open one of your events and choose Promote to put it in front of more people."
            action={
              <Link
                href="/organizer/events"
                className={buttonVariants({ variant: "ink", size: "sm" })}
              >
                Your events
              </Link>
            }
          />
        </Panel>
      ) : (
        <>
          <StatStrip
            cells={[
              ...adMetrics(totals).map(({ label, value }) => ({ label, value })),
              { label: "Tickets sold", value: count(totals.ticketsSold) },
              { label: "Sales from promotions", value: formatKobo(totals.salesKobo) },
              { label: "Spent", value: formatKobo(sum((ad) => ad.amountKobo - ad.refundKobo)) },
            ]}
          />
          <p className="mt-3 text-[13px] text-muted-foreground">
            A purchase counts when someone came through your promotion in the 7 days before they bought. Your own visits aren&apos;t counted.
          </p>
          <FilterPills
            label="Which promotions"
            options={[
              { value: "now", label: "Current" },
              { value: "over", label: "Over" },
            ]}
            value={show}
            onChange={setShow}
            className="mt-7 mb-4"
          />
          {items.length ? (
            <div className="flex flex-col gap-4">
              {items.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          ) : (
            <Panel>
              <EmptyState
                icon={<Megaphone className="h-6 w-6" />}
                title={show === "now" ? "Nothing running" : "None yet"}
                description={
                  show === "now"
                    ? "Promote an event to see it here."
                    : "Promotions move here when they end."
                }
              />
            </Panel>
          )}
        </>
      )}
    </div>
  );
};

export default AdsPage;
