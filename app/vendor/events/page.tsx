"use client";

import {
  DESK,
  EmptyState,
  ErrorState,
  PageHeader,
  Panel,
} from "@/components/organizer/organizer-primitives";
import { shortDate } from "@/components/organizer/vendors/vendor-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES, toneFor } from "@/components/vera/event-poster";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useOpenEvents } from "@/lib/hooks/use-vendors";
import { CalendarSearch } from "lucide-react";
import Link from "next/link";

const OpenEventsPage = () => {
  const events = useOpenEvents();
  return (
    <div className={DESK}>
      <PageHeader
        lead="find"
        accent="events."
        description="Events whose organisers are taking requests from vendors. Ask for a stall; the organiser approves or declines."
      />
      <div className="pb-12">
        {events.isError ? (
          <ErrorState
            message="Couldn't load events."
            onRetry={() => events.refetch()}
          />
        ) : events.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-64 rounded-[28px]" />
            ))}
          </div>
        ) : !events.data?.length ? (
          <Panel>
            <EmptyState
              icon={<CalendarSearch className="h-6 w-6" />}
              title="no events taking requests"
              description="Nobody's taking requests right now. Keep your shop and catalogue up to date: organisers also invite vendors they find."
            />
          </Panel>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {events.data.map((event) => {
              const image = cloudinaryVariant(event.imageUrl, "card");
              const tone = POSTER_TONES[toneFor(event.id)];
              return (
                <li
                  key={event.id}
                  className="relative flex flex-col overflow-hidden rounded-[28px] border-[1.5px] border-border transition-colors hover:border-foreground"
                >
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt=""
                      className="aspect-[16/9] w-full object-cover"
                    />
                  ) : (
                    <div
                      className="aspect-[16/9] w-full"
                      style={{ backgroundColor: tone.bg }}
                    />
                  )}
                  <div className="flex flex-col gap-1 p-4">
                    <Link
                      href={`/vendor/events/${event.id}`}
                      className="text-[17px] font-bold after:absolute after:inset-0"
                    >
                      {event.name}
                    </Link>
                    <p className="text-[13px] text-muted-foreground">
                      {[shortDate(event.startsAt), event.city]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-2 text-[13px] font-semibold">
                      Ask and pay by {shortDate(event.payBy)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default OpenEventsPage;
