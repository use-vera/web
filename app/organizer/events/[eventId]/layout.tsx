"use client";

import { EventHeader, EventHeaderSkeleton } from "@/components/organizer/event-header";
import { DESK, ErrorState, NO_SCROLLBAR } from "@/components/organizer/organizer-primitives";
import { useOrganizerEvent } from "@/lib/hooks/use-organizer";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  BadgePercent,
  ChartNoAxesColumn,
  Download,
  LayoutGrid,
  Megaphone,
  Package,
  ScanLine,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

const TABS: { segment: string; label: string; icon: LucideIcon }[] = [
  { segment: "", label: "Overview", icon: LayoutGrid },
  { segment: "attendees", label: "Guest list", icon: Users },
  { segment: "check-in", label: "Door", icon: ScanLine },
  { segment: "insights", label: "Insights", icon: ChartNoAxesColumn },
  { segment: "add-ons", label: "Add-ons", icon: Package },
  { segment: "vendors", label: "Vendors", icon: Store },
  { segment: "promo-codes", label: "Promo codes", icon: BadgePercent },
  { segment: "promote", label: "Promote", icon: Megaphone },
  { segment: "exports", label: "Exports", icon: Download },
];

const EventLayout = ({ children }: { children: React.ReactNode }) => {
  const { eventId } = useParams<{ eventId: string }>();
  const pathname = usePathname();
  const base = `/organizer/events/${eventId}`;

  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data?.event;

  /* The editor is a full form with its own heading and save bar; the tab chrome would only crowd it. */
  if (pathname === `${base}/edit`) {
    return <>{children}</>;
  }

  if (eventQuery.isError) {
    return (
      <div className={DESK}>
        <ErrorState message="Couldn't load this event. It may have been deleted, or you may not have access to it." onRetry={() => eventQuery.refetch()} />
      </div>
    );
  }

  /* Only the overview is about the event itself; the rest are places to work. */
  const slim = pathname !== base;

  return (
    <div className={DESK}>
      <div className={cn("flex flex-col gap-4 pt-[clamp(16px,2.4vw,32px)]", slim ? "pb-1" : "pb-3")}>
        <Link
          href="/organizer/events"
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All events
        </Link>

        {event ? <EventHeader event={event} slim={slim} /> : <EventHeaderSkeleton slim={slim} />}
      </div>

      {/* Sticky so the sections stay one tap away on a long guest list. Below the phone's top bar on small screens. */}
      <nav aria-label="Event sections" className="sticky top-16 z-20 -mx-[clamp(16px,3vw,40px)] bg-background px-[clamp(16px,3vw,40px)] py-3 lg:top-0">
        <div className={cn("flex gap-2 overflow-x-auto", NO_SCROLLBAR)}>
          {TABS.map((tab) => {
            const href = tab.segment ? `${base}/${tab.segment}` : base;
            /* A section's own pages (a stall, the plan) keep its tab lit. */
            const active = pathname === href || (tab.segment !== "" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={tab.label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:border-foreground",
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="pt-3">{children}</div>
    </div>
  );
};

export default EventLayout;
