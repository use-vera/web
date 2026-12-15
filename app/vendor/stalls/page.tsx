"use client";

import {
  DESK,
  EmptyState,
  ErrorState,
  FilterPills,
  PageHeader,
  Panel,
} from "@/components/organizer/organizer-primitives";
import {
  LinkButton,
  naira,
  shortDate,
  StageBadge,
} from "@/components/organizer/vendors/vendor-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useMyStalls } from "@/lib/hooks/use-vendors";
import { VENDOR_STAGE_LABELS, type StallSummary } from "@/lib/types/vendors";
import { ChevronRight, Tent } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type Group = "waiting" | "requested" | "confirmed" | "closed";

const GROUPS: { value: Group; label: string; empty: string }[] = [
  {
    value: "waiting",
    label: "Waiting on you",
    empty: "Invitations to answer and stalls to pay for show up here.",
  },
  {
    value: "requested",
    label: "Asked to join",
    empty:
      "Events you've asked to join show up here while the organiser decides.",
  },
  {
    value: "confirmed",
    label: "Confirmed",
    empty: "Stalls that are yours show up here.",
  },
  {
    value: "closed",
    label: "Closed",
    empty:
      "Declined, expired and withdrawn stalls are kept here for the record.",
  },
];

const groupOf = (stall: StallSummary): Group =>
  stall.status === "invited" || stall.status === "awaiting_payment"
    ? "waiting"
    : stall.status === "requested"
      ? "requested"
      : stall.status === "confirmed"
        ? "confirmed"
        : "closed";

const detail = (stall: StallSummary) => {
  switch (stall.status) {
    case "invited":
      return `Invited · answer by ${shortDate(stall.payBy)}`;
    case "awaiting_payment":
      return `Pay ${naira(stall.price.totalKobo)} by ${shortDate(stall.payBy)}`;
    case "requested":
      return `Asked ${shortDate(stall.createdAt)}`;
    case "confirmed":
      return "Your stall";
    default:
      return stall.closedReason || VENDOR_STAGE_LABELS[stall.status];
  }
};

const StallsPage = () => {
  const stalls = useMyStalls();
  const [picked, setPicked] = useState<Group | null>(null);
  const all = useMemo(() => stalls.data ?? [], [stalls.data]);
  const counts = useMemo(() => {
    const out: Record<Group, number> = {
      waiting: 0,
      requested: 0,
      confirmed: 0,
      closed: 0,
    };
    all.forEach((stall) => {
      out[groupOf(stall)] += 1;
    });
    return out;
  }, [all]);
  // Until they pick, open on the first group with anything in it.
  const group: Group =
    picked ?? GROUPS.find((item) => counts[item.value] > 0)?.value ?? "waiting";
  const shown = all.filter((stall) => groupOf(stall) === group);
  const info = GROUPS.find((item) => item.value === group) ?? GROUPS[0];

  return (
    <div className={DESK}>
      <PageHeader
        lead="your"
        accent="stalls."
        description="Every event you've been invited to or asked to join, by where it stands."
      />
      <div className="flex flex-col gap-4 pb-12">
        <FilterPills
          label="Where your stalls stand"
          value={group}
          onChange={setPicked}
          options={GROUPS.map((item) => ({
            value: item.value,
            label: counts[item.value]
              ? `${item.label} · ${counts[item.value]}`
              : item.label,
          }))}
        />
        {stalls.isError ? (
          <ErrorState
            message="Couldn't load your stalls."
            onRetry={() => stalls.refetch()}
          />
        ) : stalls.isLoading ? (
          <Skeleton className="h-40 w-full rounded-[28px]" />
        ) : shown.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<Tent className="h-6 w-6" />}
              title={group === "closed" ? "nothing here" : "nothing yet"}
              description={info.empty}
              action={
                group !== "closed" ? (
                  <LinkButton variant="line" size="sm" href="/vendor/events">
                    Find events
                  </LinkButton>
                ) : undefined
              }
            />
          </Panel>
        ) : (
          <Panel>
            <ul>
              {shown.map((stall, index) => {
                const image = cloudinaryVariant(
                  stall.event?.imageUrl ?? "",
                  "thumb",
                );
                return (
                  <li
                    key={stall.id}
                    className={
                      index ? "border-t-[1.5px] border-border" : undefined
                    }
                  >
                    <Link
                      href={`/vendor/stalls/${stall.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-foreground/[0.03] sm:px-6"
                    >
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={image}
                          alt=""
                          className="h-14 w-14 shrink-0 rounded-[16px] object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold">
                          {stall.event?.name}
                        </p>
                        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                          {stall.event
                            ? `${shortDate(stall.event.startsAt)} · `
                            : ""}
                          {stall.stallType.name} · {detail(stall)}
                        </p>
                      </div>
                      <StageBadge
                        status={stall.status}
                        labels={VENDOR_STAGE_LABELS}
                        className="hidden sm:inline-flex"
                      />
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
};

export default StallsPage;
