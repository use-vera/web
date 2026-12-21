"use client";

import { AdStatePill, adMetrics, count, formatName, formatsLabel, rate } from "@/components/ads/ad-parts";
import RefusedBanner from "@/components/ads/refused-banner";
import { DESK, ErrorState, FilterPills, PageHeader, Panel, PanelHeader } from "@/components/organizer/organizer-primitives";
import { SalesBarChart } from "@/components/organizer/sales-bar-chart";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES, type PosterTone } from "@/components/vera/event-poster";
import { adDayLabel, adRunLabel, addDays, lagosToday } from "@/lib/ad-days";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { formatKobo } from "@/lib/format-currency";
import { useAdInsights } from "@/lib/hooks/use-ads";
import type { AdInsights } from "@/lib/types/ads";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

type Metric = "views" | "clicks" | "visits" | "purchases";

const METRICS: { value: Metric; label: string; noun: [string, string] }[] = [
  { value: "views", label: "Impressions", noun: ["impression", "impressions"] },
  { value: "clicks", label: "Clicks", noun: ["click", "clicks"] },
  { value: "visits", label: "Visits", noun: ["visit", "visits"] },
  { value: "purchases", label: "Purchases", noun: ["purchase", "purchases"] },
];

const TONES: PosterTone[] = ["green", "yellow", "cream", "blue", "pink"];

/** The five numbers, each saying what it means. */
const Metrics = ({ results }: { results: Parameters<typeof adMetrics>[0] }) => (
  <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
    {adMetrics(results).map((metric, index) => {
      const tone = TONES[index];
      return (
        <div
          key={metric.label}
          className={`flex min-w-0 flex-col gap-1 rounded-[24px] p-[clamp(16px,1.6vw,22px)] ${tone === "cream" ? "ring-1 ring-border ring-inset" : ""}`}
          style={{ backgroundColor: POSTER_TONES[tone].bg, color: POSTER_TONES[tone].fg }}
        >
          <dt className="text-[13px] font-semibold opacity-75">{metric.label}</dt>
          <dd style={{ lineHeight: 1.05 }} className="truncate text-[clamp(24px,2.4vw,34px)] font-extrabold tracking-[-0.035em] tabular-nums">
            {metric.value}
          </dd>
          <dd className="text-[13px] leading-snug opacity-75">{metric.meaning}</dd>
        </div>
      );
    })}
  </dl>
);

const Fact = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <div className="flex items-baseline justify-between gap-6 border-t border-border px-5 py-3.5 sm:px-6">
    <dt className="text-[15px] text-muted-foreground">{label}</dt>
    <dd className="text-right">
      <span className="text-[17px] font-extrabold tracking-[-0.01em] tabular-nums">{value}</span>
      {note ? <span className="block text-[13px] text-muted-foreground">{note}</span> : null}
    </dd>
  </div>
);

/** Banner against featured, to know which to buy next time. */
const FormatTable = ({ formats }: { formats: AdInsights["formats"] }) => {
  const rows: { label: string; value: (format: AdInsights["formats"][number]) => string }[] = [
    { label: "Impressions", value: (format) => count(format.views) },
    { label: "Clicks", value: (format) => count(format.clicks) },
    { label: "Click-through rate", value: (format) => rate(format.clicks, format.views) },
    { label: "Event page visits", value: (format) => count(format.visits) },
    { label: "Ticket purchases", value: (format) => count(format.purchases) },
    { label: "Sales", value: (format) => formatKobo(format.salesKobo) },
    { label: "Spent", value: (format) => formatKobo(format.spentKobo) },
  ];
  return (
    <Panel>
      <PanelHeader title="Banner or featured" description="Which one did more for you" />
      <table className="w-full text-[15px]">
        <thead>
          <tr className="text-left">
            <th className="px-5 pb-2 sm:px-6">
              <span className="sr-only">What</span>
            </th>
            {formats.map((format) => (
              <th key={format.format} scope="col" className="px-5 pb-2 text-right font-bold sm:px-6">
                {formatName(format.format)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-border">
              <th scope="row" className="px-5 py-3 text-left font-normal text-muted-foreground sm:px-6">
                {row.label}
              </th>
              {formats.map((format) => (
                <td key={format.format} className="px-5 py-3 text-right font-bold tabular-nums sm:px-6">
                  {row.value(format)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
};

/** What the numbers say, for deciding about the next one. */
const verdict = (results: { views: number; clicks: number; visits: number; purchases: number }) => {
  if (!results.views) return "Nobody has seen it yet. Numbers show up here within a few seconds of someone seeing it.";
  if (!results.clicks) return "People are seeing it but nobody has opened it yet. A clearer picture with fewer words usually helps.";
  if (!results.purchases) return "People are opening it but haven't bought yet. Check your event page has the date, place and price near the top.";
  return `It brought ${count(results.visits)} ${results.visits === 1 ? "person" : "people"} to your event, and ${count(results.purchases)} ticket ${results.purchases === 1 ? "purchase" : "purchases"}.`;
};

const AdInsightsPage = () => {
  const { adId } = useParams<{ adId: string }>();
  const query = useAdInsights(adId);
  const [metric, setMetric] = useState<Metric>("views");
  const back = { href: "/organizer/ads", label: "All promotions" };

  if (query.isError) {
    return (
      <div className={DESK}>
        <PageHeader lead="this" accent="promotion." back={back} />
        <Panel>
          <ErrorState message={getApiErrorMessage(query.error, "Couldn't load this promotion.")} onRetry={() => void query.refetch()} />
        </Panel>
      </div>
    );
  }
  if (!query.data) {
    return (
      <div className={DESK}>
        <Skeleton className="mt-10 h-14 w-80 rounded-3xl" />
        <Skeleton className="mt-6 h-32 w-full rounded-[24px]" />
        <Skeleton className="mt-4 h-72 w-full rounded-[28px]" />
      </div>
    );
  }

  const { ad, insights } = query.data;
  const spentKobo = ad.amountKobo - ad.refundKobo;
  const started = ad.firstDay <= lagosToday();
  /* Every day of the run, so one that's just begun isn't a single bar. */
  const byDay = new Map(insights.days.map((day) => [day.day, day]));
  const lastShown = [ad.lastDay, insights.days.at(-1)?.day ?? ""].sort().at(-1) as string;
  const points = [];
  for (let day = ad.firstDay; day <= lastShown; day = addDays(day, 1)) {
    points.push({ key: day, label: String(Number(day.slice(8))), fullLabel: adDayLabel(day), value: byDay.get(day)?.[metric] ?? 0 });
  }
  const chosen = METRICS.find((item) => item.value === metric) ?? METRICS[0];

  return (
    <div className={DESK}>
      <PageHeader
        accent={ad.eventName}
        back={back}
        description={`${formatsLabel(ad)}, ${adRunLabel(ad.firstDay, ad.lastDay)}`}
        actions={
          <>
            <AdStatePill state={ad.state} />
            {ad.canRenew ? (
              <Link href={`/organizer/events/${ad.eventId}/promote?renew=${ad.id}`} className={buttonVariants({ variant: "ink", size: "sm" })}>
                {ad.state === "live" ? "Extend" : "Renew"}
              </Link>
            ) : null}
          </>
        }
      />

      <div className="flex flex-col gap-4 pb-12">
        {ad.review === "refused" && !ad.refundState ? <RefusedBanner ad={ad} /> : null}

        {!started ? (
          <Panel>
            <PanelHeader title={`Starts ${adDayLabel(ad.firstDay)}`} description="Its numbers show up here from then, as they happen." />
          </Panel>
        ) : (
          <>
            <Metrics results={ad} />
            <p className="text-[15px] font-semibold text-pretty">{verdict(ad)}</p>

            <Panel>
              <PanelHeader title="Day by day" />
              <div className="flex flex-col gap-6 px-5 pb-5 sm:px-6">
                <FilterPills label="What to show" options={METRICS} value={metric} onChange={setMetric} />
                <SalesBarChart
                  points={points}
                  noun={chosen.noun}
                  emptyText={`No ${chosen.noun[1]} yet.`}
                  labelEvery={points.length > 14 ? 3 : 1}
                />
              </div>
            </Panel>

            <div className="grid items-start gap-4 lg:grid-cols-2">
              {insights.formats.length > 1 ? <FormatTable formats={insights.formats} /> : null}
              <Panel>
                <PanelHeader title="Was it worth it" />
                <dl>
                  <Fact label="You spent" value={formatKobo(spentKobo)} />
                  <Fact label="Sales from it" value={formatKobo(ad.salesKobo)} note={`${count(ad.ticketsSold)} ${ad.ticketsSold === 1 ? "ticket" : "tickets"}`} />
                  <Fact label="Cost per visit" value={ad.visits ? formatKobo(Math.round(spentKobo / ad.visits / 100) * 100) : "–"} />
                  <Fact label="Cost per purchase" value={ad.purchases ? formatKobo(Math.round(spentKobo / ad.purchases / 100) * 100) : "–"} />
                </dl>
              </Panel>
            </div>
          </>
        )}

        <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          A purchase counts when someone came through your promotion in the 7 days before they bought. If they came through two, the last one
          gets it. Visits count each person once, and your own visits aren&apos;t counted.
        </p>
      </div>
    </div>
  );
};

export default AdInsightsPage;
