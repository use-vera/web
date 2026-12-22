import { EventStatusBadge, RecurringBadge } from "@/components/organizer/event-status-badge";
import { Meter } from "@/components/organizer/organizer-primitives";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import EventPoster from "@/components/vera/event-poster";
import { daysUntil, getOrganizerEventBadge } from "@/lib/event-status";
import { googleMapsDirectionsUrl } from "@/lib/maps";
import { type OrganizerEventApi } from "@/lib/types/organizer";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Eye, LayoutTemplate, Pencil } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";

const dayOf = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "long" }).format(new Date(iso));

const timeOf = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

/** "in 11 days"; nothing once it has started, when the status says the rest. */
const countdown = (event: OrganizerEventApi) => {
  const badge = getOrganizerEventBadge(event);
  if (badge === "live" || badge === "ended" || badge === "cancelled") return "";
  const days = daysUntil(event.nextOccurrenceAt);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
};

const Fact = ({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) => (
  <div className="min-w-0 border-t-[1.5px] border-border pt-3">
    <dt className="text-[13px] text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 truncate text-[17px] font-bold tracking-[-0.01em]">{value}</dd>
    {children ? <dd className="mt-0.5 text-[13px] text-muted-foreground">{children}</dd> : null}
  </div>
);

const Actions = ({ event, slim = false }: { event: OrganizerEventApi; slim?: boolean }) => {
  const line = cn(buttonVariants({ variant: "line", size: "sm" }), "border-border hover:border-foreground hover:bg-transparent");
  /* On a slim header the words go on a phone; each keeps its name for screen readers. */
  const words = slim ? "max-sm:sr-only" : undefined;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/organizer/events/${event._id}/edit`} className={buttonVariants({ variant: "ink", size: "sm" })}>
        <Pencil aria-hidden="true" className="h-4 w-4" />
        <span className={words}>Edit</span>
      </Link>
      {/* The public route only serves published events, so a draft's link would 404. */}
      {event.status === "published" ? (
        <Link href={`/events/${event._id}`} className={line}>
          <Eye aria-hidden="true" className="h-4 w-4" />
          <span className={words}>View live</span>
        </Link>
      ) : null}
      <Link href={`/organizer/pages/${event._id}`} className={line}>
        <LayoutTemplate aria-hidden="true" className="h-4 w-4" />
        <span className={words}>Page builder</span>
      </Link>
    </div>
  );
};

/**
 * Who this event is, above its sections. In full on the overview: the
 * picture, the name, and when, where and how it's selling. On the other
 * sections it's slim, so the guest list or the door gets the room.
 */
export const EventHeader = ({ event, slim }: { event: OrganizerEventApi; slim: boolean }) => {
  const status = (
    <>
      <EventStatusBadge event={event} />
      {event.recurrence && event.recurrence.type !== "none" ? <RecurringBadge /> : null}
    </>
  );

  if (slim) {
    return (
      <header className="flex items-center gap-3.5">
        <EventPoster seed={event._id} imageUrl={event.imageUrl} imageVariant="thumb" close className="h-14 w-14 shrink-0 rounded-[16px]" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
          <h1 className="max-w-full truncate text-[clamp(20px,2.2vw,28px)] leading-tight font-extrabold tracking-[-0.035em]">{event.name}</h1>
          <span className="flex shrink-0 gap-2">{status}</span>
        </div>
        <Actions event={event} slim />
      </header>
    );
  }

  const sold = event.soldTickets || 0;
  const capacity = event.expectedTickets || 0;
  const percent = capacity > 0 ? Math.round((sold / capacity) * 100) : 0;
  const [venue, ...rest] = event.address.split(",").map((part) => part.trim());
  const directions = googleMapsDirectionsUrl({ latitude: event.latitude, longitude: event.longitude, address: event.address });
  const away = countdown(event);

  return (
    <header className="grid gap-5 md:grid-cols-[minmax(220px,320px)_minmax(0,1fr)] md:gap-[clamp(20px,2.6vw,36px)]">
      <EventPoster
        seed={event._id}
        imageUrl={event.imageUrl}
        className="aspect-[2/1] w-full rounded-[28px] md:aspect-auto md:min-h-[244px]"
      />

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">{status}</div>
            <div className="max-lg:hidden">
              <Actions event={event} />
            </div>
          </div>
          <h1
            style={{ lineHeight: 1 }}
            className={cn(
              "font-extrabold tracking-[-0.045em] text-balance break-words",
              /* A long name steps down so it's read whole. */
              event.name.length > 36 ? "text-[clamp(28px,3.2vw,42px)]" : "text-[clamp(32px,4.2vw,56px)]",
            )}
          >
            {event.name}
          </h1>
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-x-5 gap-y-4 lg:grid-cols-[1fr_1.25fr_1fr]">
          <Fact label="When" value={dayOf(event.nextOccurrenceAt)}>
            {[timeOf(event.nextOccurrenceAt), away].filter(Boolean).join(", ")}
          </Fact>
          <Fact label="Where" value={venue || "Not set yet"}>
            {directions ? (
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-fit max-w-full items-center gap-1 hover:text-foreground hover:underline hover:underline-offset-4"
              >
                <span className="truncate">{rest.join(", ") || "Get directions"}</span>
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="sr-only"> (opens directions in Google Maps)</span>
              </a>
            ) : (
              rest.join(", ") || null
            )}
          </Fact>
          <div className="col-span-2 min-w-0 border-t-[1.5px] border-border pt-3 lg:col-span-1">
            <dt className="text-[13px] text-muted-foreground">Tickets sold</dt>
            <dd className="mt-0.5 flex items-baseline justify-between gap-3 text-[17px] font-bold tracking-[-0.01em] tabular-nums">
              <span>
                {sold.toLocaleString("en-NG")}
                {capacity ? <span className="font-medium text-muted-foreground"> of {capacity.toLocaleString("en-NG")}</span> : null}
              </span>
              {capacity ? <span className="text-[13px] text-muted-foreground">{percent}%</span> : null}
            </dd>
            {capacity ? (
              <dd className="mt-2">
                <Meter percent={percent} />
              </dd>
            ) : null}
          </div>
        </dl>

        <div className="lg:hidden">
          <Actions event={event} />
        </div>
      </div>
    </header>
  );
};

/** The same shape while it loads, so nothing below jumps. */
export const EventHeaderSkeleton = ({ slim }: { slim: boolean }) =>
  slim ? (
    <div className="flex items-center gap-3.5" aria-busy="true">
      <Skeleton className="h-14 w-14 rounded-[16px]" />
      <Skeleton className="h-8 w-64 max-w-full rounded-xl" />
    </div>
  ) : (
    <div className="grid gap-5 md:grid-cols-[minmax(220px,320px)_minmax(0,1fr)] md:gap-[clamp(20px,2.6vw,36px)]" aria-busy="true">
      <Skeleton className="aspect-[2/1] w-full rounded-[28px] md:aspect-auto md:min-h-[244px]" />
      <div className="flex flex-col gap-5">
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-14 w-3/4 rounded-2xl" />
        <Skeleton className="mt-auto h-16 w-full rounded-2xl" />
      </div>
    </div>
  );
