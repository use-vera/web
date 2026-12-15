"use client";

import {
  EmptyState,
  ErrorState,
  FilterPills,
  Meter,
  Panel,
  PanelHeader,
  StatStrip,
} from "@/components/organizer/organizer-primitives";
import {
  LinkButton,
  naira,
  shortDate,
  StageBadge,
  VendorLogo,
} from "@/components/organizer/vendors/vendor-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { useEventStalls, useStallPlan } from "@/lib/hooks/use-vendors";
import {
  categoryLabel,
  stageOf,
  type Stage,
  type StallSummary,
} from "@/lib/types/vendors";
import {
  ChevronRight,
  ClipboardList,
  HandCoins,
  Search,
  Send,
  Store,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";

const STAGES: { value: Stage; label: string; empty: string }[] = [
  {
    value: "confirmed",
    label: "Confirmed",
    empty: "Vendors who've paid for their stall show up here.",
  },
  {
    value: "awaiting_payment",
    label: "Awaiting payment",
    empty: "Vendors who've said yes and still need to pay show up here.",
  },
  {
    value: "invited",
    label: "Invited",
    empty: "Vendors you've invited, waiting to answer, show up here.",
  },
  {
    value: "requested",
    label: "Asked to join",
    empty: "Vendors asking for a stall show up here for you to review.",
  },
  {
    value: "closed",
    label: "Closed",
    empty:
      "Declined, expired and withdrawn invitations are kept here for the record.",
  },
];

/* What each row says under the vendor's name, for where it stands. */
const rowDetail = (stall: StallSummary) => {
  switch (stall.status) {
    case "invited":
      return `Invited ${shortDate(stall.createdAt)} · answer by ${shortDate(stall.payBy)}`;
    case "requested":
      return `Asked ${shortDate(stall.createdAt)}`;
    case "awaiting_payment":
      return `Pays ${naira(stall.price.totalKobo)} by ${shortDate(stall.payBy)}`;
    case "confirmed":
      return stall.confirmedAt
        ? `Paid ${shortDate(stall.confirmedAt)}`
        : "Confirmed";
    default:
      return stall.closedReason || "Closed";
  }
};

/* Before any plan: how vendors work at a Vera event, in three steps. */
const Introduction = ({ eventId }: { eventId: string }) => (
  <Panel>
    <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
      <div className="flex flex-col gap-4">
        <h2 className="text-[clamp(26px,3vw,36px)] leading-tight font-extrabold lowercase">
          bring in vendors.
        </h2>
        <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
          Food, drinks, fashion, art: independent vendors sell to your guests,
          and each one pays you for their stall. Start by deciding what stalls
          you have and what each costs. Nothing goes out to anyone until you
          invite them.
        </p>
        <div>
          <LinkButton
            size="lg"
            variant="ink"
            href={`/organizer/events/${eventId}/vendors/plan`}
          >
            <ClipboardList className="h-4 w-4" />
            Plan your stalls
          </LinkButton>
        </div>
      </div>
      <ol className="flex flex-col gap-3">
        {[
          {
            icon: ClipboardList,
            title: "Plan your stalls",
            body: "The kinds of stall, how many of each, what's included and the fee.",
          },
          {
            icon: Send,
            title: "Invite vendors",
            body: "Browse vendors, shortlist a few, and invite the ones you want. You can also let vendors ask to join.",
          },
          {
            icon: HandCoins,
            title: "They pay, you earn",
            body: "Each vendor pays the stall fee plus Vera's 5% + ₦100. You receive the full fee once the event is over.",
          },
        ].map((step, index) => (
          <li
            key={step.title}
            className="flex gap-4 rounded-[22px] p-4"
            style={{
              backgroundColor:
                POSTER_TONES[(["green", "yellow", "blue"] as const)[index]].bg,
              color:
                POSTER_TONES[(["green", "yellow", "blue"] as const)[index]].fg,
            }}
          >
            <step.icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-[15px] font-bold">{step.title}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed font-medium opacity-80">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </Panel>
);

const EventVendorsPage = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const planQuery = useStallPlan(eventId);
  const stallsQuery = useEventStalls(eventId);
  const [picked, setStage] = useState<Stage | null>(null);
  const plan = planQuery.data;
  const stalls = useMemo(() => stallsQuery.data ?? [], [stallsQuery.data]);

  const counts = useMemo(() => {
    const out: Record<Stage, number> = {
      confirmed: 0,
      awaiting_payment: 0,
      invited: 0,
      requested: 0,
      closed: 0,
    };
    stalls.forEach((stall) => {
      out[stageOf(stall.status)] += 1;
    });
    return out;
  }, [stalls]);
  // Until the organiser picks, open on requests waiting for them, else the first group with anyone in it.
  const stage: Stage =
    picked ??
    (counts.requested
      ? "requested"
      : (STAGES.find((item) => counts[item.value] > 0)?.value ?? "confirmed"));

  if (planQuery.isError || stallsQuery.isError) {
    return (
      <ErrorState
        message="Couldn't load this event's vendors."
        onRetry={() => (planQuery.refetch(), stallsQuery.refetch())}
      />
    );
  }
  if (planQuery.isLoading || !plan) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-32 w-full rounded-[28px]" />
        <Skeleton className="h-64 w-full rounded-[28px]" />
      </div>
    );
  }
  if (!plan.planned) {
    return <Introduction eventId={eventId} />;
  }

  const totalStalls = plan.types.reduce((sum, type) => sum + type.quantity, 0);
  const confirmedStalls = plan.types.reduce(
    (sum, type) => sum + type.confirmed,
    0,
  );
  const earned = stalls
    .filter((stall) => stall.status === "confirmed")
    .reduce((sum, stall) => sum + stall.price.feeKobo, 0);
  const shown = stalls.filter((stall) => stageOf(stall.status) === stage);
  const stageInfo = STAGES.find((item) => item.value === stage) ?? STAGES[0];

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] text-muted-foreground">
          Vendors pay by{" "}
          <span className="font-semibold text-foreground">
            {plan.payBy ? shortDate(plan.payBy) : "—"}
          </span>
          .{" "}
          {plan.acceptsRequests
            ? "Vendors can also ask to join."
            : "Invitation only."}
        </p>
        <div className="flex flex-wrap gap-2">
          <LinkButton
            variant="line"
            size="sm"
            href={`/organizer/events/${eventId}/vendors/plan`}
          >
            Edit stall plan
          </LinkButton>
          <LinkButton
            variant="ink"
            size="sm"
            href={`/organizer/vendors?event=${eventId}`}
          >
            <Search className="h-4 w-4" />
            Find vendors
          </LinkButton>
        </div>
      </div>

      <StatStrip
        cells={[
          {
            label: "Stalls filled",
            value: `${confirmedStalls} of ${totalStalls}`,
          },
          { label: "Awaiting payment", value: counts.awaiting_payment },
          {
            label: "Asking to join",
            value: counts.requested,
            note: counts.requested ? "Waiting for you" : undefined,
          },
          {
            label: "Stall fees",
            value: naira(earned),
            note: "Yours after the event",
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title="Your stalls"
          description="What each kind of stall costs, and how full it is."
        />
        <ul className="flex flex-col">
          {plan.types.map((type) => (
            <li
              key={type.id}
              className="flex flex-col gap-3 border-t-[1.5px] border-border px-5 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">{type.name}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {categoryLabel(type.category)} ·{" "}
                  {type.feeKobo > 0 ? `${naira(type.feeKobo)} to you` : "Free"}
                  {type.includes ? ` · ${type.includes}` : ""}
                </p>
              </div>
              <div className="flex w-full flex-col gap-1.5 sm:w-64">
                <Meter percent={(type.confirmed / type.quantity) * 100} />
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  {type.confirmed} confirmed · {type.inProgress} in progress ·{" "}
                  {type.left} left
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <PanelHeader
          title="Vendors"
          description="Everyone you've invited or who's asked to join, by where they stand."
        />
        <div className="px-5 pb-4 sm:px-6">
          <FilterPills
            label="Where vendors stand"
            value={stage}
            onChange={setStage}
            options={STAGES.map((item) => ({
              value: item.value,
              label: counts[item.value]
                ? `${item.label} · ${counts[item.value]}`
                : item.label,
            }))}
          />
        </div>
        {stallsQuery.isLoading ? (
          <div className="flex flex-col gap-3 px-5 pb-5 sm:px-6">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title={`nobody ${stage === "closed" ? "here" : "yet"}`}
            description={stageInfo.empty}
            action={
              stage === "invited" || stage === "confirmed" ? (
                <LinkButton
                  variant="line"
                  size="sm"
                  href={`/organizer/vendors?event=${eventId}`}
                >
                  Find vendors
                </LinkButton>
              ) : undefined
            }
          />
        ) : (
          <ul className="flex flex-col">
            {shown.map((stall) => (
              <li key={stall.id} className="border-t-[1.5px] border-border">
                <Link
                  href={`/organizer/events/${eventId}/vendors/stalls/${stall.id}`}
                  className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-foreground/[0.03] sm:px-6"
                >
                  {stall.vendor ? <VendorLogo vendor={stall.vendor} /> : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold">
                      {stall.vendor?.name}
                    </p>
                    <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                      {stall.stallType.name} · {rowDetail(stall)}
                    </p>
                  </div>
                  <StageBadge
                    status={stall.status}
                    className="hidden sm:inline-flex"
                  />
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
};

export default EventVendorsPage;
