"use client";

import { DESK, ErrorState, Panel, PanelHeader } from "@/components/organizer/organizer-primitives";
import { LinkButton, naira, shortDate, VendorLogo } from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useMyEvents, useOrganizerEvent } from "@/lib/hooks/use-organizer";
import { useShortlist, useVendorProfile } from "@/lib/hooks/use-vendors";
import { categoryLabel, ITEM_KIND_LABELS, type ItemKind, type VendorItem } from "@/lib/types/vendors";
import { ArrowLeft, AtSign, ChevronRight, Send, Star } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { toast } from "sonner";

const KIND_ORDER: ItemKind[] = ["made_to_order", "ready_stock", "service"];

const ItemRow = ({ item }: { item: VendorItem }) => {
  const photo = cloudinaryVariant(item.photoUrl, "thumb");
  const options = item.variants.length > 1 || item.variants[0]?.name !== "Standard" ? item.variants.map((variant) => variant.name).join(" · ") : "";
  return (
    <li className="flex items-center gap-4 border-t-[1.5px] border-border px-5 py-4 sm:px-6">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="h-14 w-14 shrink-0 rounded-[16px] object-cover" />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">
          {item.name}
          {item.adultOnly ? <span className="ml-2 text-xs font-semibold text-muted-foreground">18+</span> : null}
        </p>
        {item.description ? <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{item.description}</p> : null}
        {options ? <p className="mt-0.5 text-[13px] text-muted-foreground">{options}</p> : null}
      </div>
      <span className="shrink-0 text-[15px] font-semibold tabular-nums">{naira(item.priceKobo)}</span>
    </li>
  );
};

/* Without an event in hand: the organiser's coming published events to invite to. */
const ChooseEvent = ({ vendorId }: { vendorId: string }) => {
  const events = useMyEvents({ status: "published", limit: 50 });
  const [now] = useState(() => Date.now());
  const upcoming = (events.data?.items ?? []).filter((event) => new Date(event.nextOccurrenceAt ?? event.startsAt).getTime() > now);
  return (
    <Panel>
      <PanelHeader title="Invite to an event" description="Choose which of your events. You'll pick the stall and review it before anything is sent." />
      {events.isLoading ? (
        <div className="px-5 pb-5 sm:px-6">
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      ) : upcoming.length === 0 ? (
        <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] text-muted-foreground sm:px-6">
          You have no published events coming up. Publish one, then plan its stalls to invite vendors.
        </p>
      ) : (
        <ul>
          {upcoming.map((event) => (
            <li key={event._id} className="border-t-[1.5px] border-border">
              <Link
                href={`/organizer/events/${event._id}/vendors/invite/${vendorId}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-foreground/[0.03] sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold">{event.name}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{shortDate(event.nextOccurrenceAt ?? event.startsAt)}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

const Profile = () => {
  const { vendorId } = useParams<{ vendorId: string }>();
  const eventId = useSearchParams().get("event");
  const profile = useVendorProfile(vendorId);
  const eventQuery = useOrganizerEvent(eventId ?? "");
  const shortlist = useShortlist();
  const vendor = profile.data?.vendor;

  const grouped = useMemo(() => {
    const items = profile.data?.items ?? [];
    return KIND_ORDER.map((kind) => ({ kind, items: items.filter((item) => item.kind === kind) })).filter((group) => group.items.length);
  }, [profile.data?.items]);

  const back = eventId ? `/organizer/vendors?event=${eventId}` : "/organizer/vendors";

  if (profile.isError) {
    return (
      <div className={DESK}>
        <ErrorState message="Couldn't load this vendor." onRetry={() => profile.refetch()} />
      </div>
    );
  }

  const toggle = async () => {
    if (!vendor) return;
    try {
      await shortlist.mutateAsync({ vendorId: vendor.id, on: !vendor.shortlisted });
      toast.success(vendor.shortlisted ? "Taken off your shortlist" : "Added to your shortlist");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't update your shortlist."));
    }
  };

  return (
    <div className={DESK}>
      <div className="flex flex-col gap-6 pt-[clamp(16px,2.4vw,32px)] pb-12">
        <Link
          href={back}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Vendors
        </Link>

        {!vendor ? (
          <Skeleton className="h-40 w-full rounded-[28px]" />
        ) : (
          <header className="flex flex-col gap-5 md:flex-row md:items-center">
            <VendorLogo vendor={vendor} className="h-24 w-24 rounded-[28px] text-[28px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h1 className="text-[clamp(30px,4vw,52px)] leading-none font-extrabold">{vendor.name}</h1>
              <p className="flex flex-wrap items-center gap-x-2 text-[15px] text-muted-foreground">
                {vendor.city ? <span>{vendor.city}</span> : null}
                {vendor.city ? <span aria-hidden="true">·</span> : null}
                <span>{vendor.categories.map(categoryLabel).join(", ")}</span>
                <span aria-hidden="true">·</span>
                <span>{vendor.stallsCount > 0 ? `${vendor.stallsCount} Vera ${vendor.stallsCount === 1 ? "event" : "events"}` : "New to Vera"}</span>
                {vendor.instagram ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={`https://instagram.com/${encodeURIComponent(vendor.instagram)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-foreground underline-offset-4 hover:underline"
                    >
                      <AtSign className="h-3.5 w-3.5" />
                      {vendor.instagram}
                    </a>
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 md:shrink-0">
              <Button variant="line" size="sm" onClick={toggle} loading={shortlist.isPending}>
                <Star className={vendor.shortlisted ? "h-4 w-4 fill-current" : "h-4 w-4"} />
                {vendor.shortlisted ? "Shortlisted" : "Shortlist"}
              </Button>
              {eventId ? (
                <LinkButton size="sm" href={`/organizer/events/${eventId}/vendors/invite/${vendor.id}`}>
                  <Send className="h-4 w-4" />
                  Invite to {eventQuery.data?.event.name ?? "your event"}
                </LinkButton>
              ) : null}
            </div>
          </header>
        )}

        {vendor && vendor.photos.length ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {vendor.photos.slice(0, 4).map((photo) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={photo} src={cloudinaryVariant(photo, "square")} alt="" className="aspect-square w-full rounded-[22px] object-cover" />
            ))}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
          <div className="flex flex-col gap-6">
            {vendor?.bio ? (
              <Panel>
                <PanelHeader title="About" />
                <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] leading-relaxed whitespace-pre-line sm:px-6">{vendor.bio}</p>
              </Panel>
            ) : null}
            <Panel>
              <PanelHeader title="What they sell" description="Their catalogue. They choose what to bring to each event." />
              {profile.isLoading ? (
                <div className="px-5 pb-5 sm:px-6">
                  <Skeleton className="h-14 w-full rounded-2xl" />
                </div>
              ) : grouped.length === 0 ? (
                <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] text-muted-foreground sm:px-6">They haven&apos;t added items yet.</p>
              ) : (
                grouped.map((group) => (
                  <div key={group.kind}>
                    <p className="border-t-[1.5px] border-border px-5 pt-4 pb-1 text-[13px] font-semibold text-muted-foreground sm:px-6">
                      {ITEM_KIND_LABELS[group.kind]}
                    </p>
                    <ul>
                      {group.items.map((item) => (
                        <ItemRow key={item.id} item={item} />
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </Panel>
          </div>
          {vendor && !eventId ? <ChooseEvent vendorId={vendor.id} /> : null}
        </div>
      </div>
    </div>
  );
};

const VendorProfilePage = () => (
  <Suspense>
    <Profile />
  </Suspense>
);

export default VendorProfilePage;
