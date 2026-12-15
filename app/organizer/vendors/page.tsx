"use client";

import { DESK, EmptyState, ErrorState, FilterPills, PageHeader, SearchField } from "@/components/organizer/organizer-primitives";
import { VendorLogo } from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useOrganizerEvent } from "@/lib/hooks/use-organizer";
import { useShortlist, useVendorDirectory } from "@/lib/hooks/use-vendors";
import { categoryLabel, VENDOR_CATEGORIES, type Vendor, type VendorCategory } from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import { ArrowLeft, Star, Store } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";

type Who = "everyone" | "shortlist";

/* The event being invited to, carried from page to page, so the flow never forgets it. */
const withEvent = (href: string, eventId: string | null) => (eventId ? `${href}?event=${eventId}` : href);

const VendorCard = ({ vendor, eventId }: { vendor: Vendor; eventId: string | null }) => {
  const shortlist = useShortlist();
  const toggle = async () => {
    try {
      await shortlist.mutateAsync({ vendorId: vendor.id, on: !vendor.shortlisted });
      toast.success(vendor.shortlisted ? `${vendor.name} taken off your shortlist` : `${vendor.name} added to your shortlist`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't update your shortlist."));
    }
  };
  return (
    <li className="relative flex flex-col gap-4 rounded-[28px] border-[1.5px] border-border p-5 transition-colors hover:border-foreground">
      <div className="flex items-start gap-3">
        <VendorLogo vendor={vendor} className="h-14 w-14 rounded-[18px]" />
        <div className="min-w-0 flex-1">
          <Link href={withEvent(`/organizer/vendors/${vendor.id}`, eventId)} className="block truncate text-[17px] font-bold after:absolute after:inset-0">
            {vendor.name}
          </Link>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{vendor.city || "City not set"}</p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={shortlist.isPending}
          aria-pressed={vendor.shortlisted}
          aria-label={vendor.shortlisted ? `Take ${vendor.name} off your shortlist` : `Add ${vendor.name} to your shortlist`}
          className={cn(
            "relative z-10 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-[1.5px] transition-colors",
            vendor.shortlisted ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground",
          )}
        >
          <Star className={cn("h-4 w-4", vendor.shortlisted && "fill-current")} />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {vendor.categories.map((category) => (
          <span key={category} className="inline-flex h-7 items-center rounded-full border-[1.5px] border-border px-3 text-xs font-semibold">
            {categoryLabel(category)}
          </span>
        ))}
      </div>
      <p className="text-[13px] font-semibold text-muted-foreground">
        {vendor.stallsCount > 0 ? `Had a stall at ${vendor.stallsCount} Vera ${vendor.stallsCount === 1 ? "event" : "events"}` : "New to Vera"}
      </p>
    </li>
  );
};

const Directory = () => {
  const params = useSearchParams();
  const eventId = params.get("event");
  const eventQuery = useOrganizerEvent(eventId ?? "");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<VendorCategory | "">("");
  const [who, setWho] = useState<Who>("everyone");
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim(), 300);
  const directory = useVendorDirectory({ q, category, shortlisted: who === "shortlist", page });

  const changeFilter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  return (
    <div className={DESK}>
      <PageHeader
        lead="find"
        accent="vendors."
        description="Independent vendors who sell at events: food, drinks, fashion, art and more. Shortlist the ones you like, then invite them."
      />

      {eventId ? (
        <div
          className="mb-6 flex flex-col gap-3 rounded-[24px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          style={{ backgroundColor: POSTER_TONES.green.bg, color: POSTER_TONES.green.fg }}
        >
          <p className="text-[15px] font-semibold">
            Inviting vendors to <span className="font-extrabold">{eventQuery.data?.event.name ?? "your event"}</span>
          </p>
          <Link
            href={`/organizer/events/${eventId}/vendors`}
            className="inline-flex h-10 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-current px-4 text-sm font-bold transition-colors hover:bg-black/5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to the event
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchField
            className="lg:max-w-sm lg:flex-1"
            placeholder="Search vendors by name"
            value={search}
            onChange={(event) => changeFilter(setSearch)(event.target.value)}
            aria-label="Search vendors by name"
          />
          <FilterPills<Who>
            label="Whose vendors"
            value={who}
            onChange={changeFilter(setWho)}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "shortlist", label: "Your shortlist" },
            ]}
          />
        </div>
        <FilterPills<VendorCategory | "">
          label="What they sell"
          value={category}
          onChange={changeFilter(setCategory)}
          options={[{ value: "", label: "All" }, ...VENDOR_CATEGORIES]}
        />
      </div>

      <div className="pt-6 pb-12">
        {directory.isError ? (
          <ErrorState message="Couldn't load vendors." onRetry={() => directory.refetch()} />
        ) : directory.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((key) => (
              <Skeleton key={key} className="h-44 rounded-[28px]" />
            ))}
          </div>
        ) : !directory.data?.items.length ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title={who === "shortlist" ? "your shortlist is empty" : "no vendors found"}
            description={
              who === "shortlist"
                ? "Tap the star on a vendor to keep them here while you decide."
                : "Try a different name or category. New vendors join Vera every week."
            }
          />
        ) : (
          <>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {directory.data.items.map((vendor) => (
                <VendorCard key={vendor.id} vendor={vendor} eventId={eventId} />
              ))}
            </ul>
            {page > 1 || directory.data.hasMore ? (
              <div className="mt-6 flex items-center justify-center gap-2">
                <Button variant="line" size="sm" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
                  Previous
                </Button>
                <span className="px-2 text-[13px] text-muted-foreground tabular-nums">Page {page}</span>
                <Button variant="line" size="sm" disabled={!directory.data.hasMore} onClick={() => setPage((current) => current + 1)}>
                  Next
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};

/* The directory reads ?event=, which needs a boundary while it loads. */
const VendorsPage = () => (
  <Suspense>
    <Directory />
  </Suspense>
);

export default VendorsPage;
