"use client";

import {
  DESK,
  EmptyState,
  PageHeader,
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
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useMyShop, useMyStalls } from "@/lib/hooks/use-vendors";
import {
  categoryLabel,
  VENDOR_STAGE_LABELS,
  type StallSummary,
} from "@/lib/types/vendors";
import {
  CalendarSearch,
  ChevronRight,
  Pencil,
  ShoppingBag,
} from "lucide-react";
import Link from "next/link";

/* What a stall waiting on the vendor asks of them. */
const ask = (stall: StallSummary) =>
  stall.status === "invited"
    ? `Answer by ${shortDate(stall.payBy)}`
    : stall.status === "awaiting_payment"
      ? `Pay ${naira(stall.price.totalKobo)} by ${shortDate(stall.payBy)}`
      : `Waiting for the organiser`;

const ShopHome = () => {
  const shop = useMyShop();
  const stalls = useMyStalls();
  const page = shop.data;
  if (!page) return null;
  const { vendor, items } = page;
  const all = stalls.data ?? [];
  const waiting = all.filter(
    (stall) =>
      stall.status === "invited" ||
      stall.status === "awaiting_payment" ||
      stall.status === "requested",
  );

  return (
    <div className={DESK}>
      <PageHeader
        lead="your"
        accent="shop."
        actions={
          <LinkButton variant="line" size="sm" href="/vendor/shop">
            <Pencil className="h-4 w-4" />
            Edit shop
          </LinkButton>
        }
      />
      <div className="flex flex-col gap-6 pb-12">
        <Panel>
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
            <VendorLogo
              vendor={vendor}
              className="h-20 w-20 rounded-[24px] text-[22px]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[24px] leading-tight font-extrabold">
                {vendor.name}
              </p>
              <p className="mt-1 text-[15px] text-muted-foreground">
                {[
                  vendor.city,
                  vendor.categories.map(categoryLabel).join(", "),
                  vendor.instagram ? `@${vendor.instagram}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {vendor.bio ? (
                <p className="mt-2 line-clamp-2 max-w-2xl text-[15px] leading-relaxed">
                  {vendor.bio}
                </p>
              ) : null}
            </div>
          </div>
          {vendor.photos.length ? (
            <div className="flex gap-2.5 overflow-x-auto border-t-[1.5px] border-border p-5 sm:p-6">
              {vendor.photos.map((photo) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={photo}
                  src={cloudinaryVariant(photo, "square") || photo}
                  alt=""
                  className="h-24 w-24 shrink-0 rounded-[18px] object-cover"
                />
              ))}
            </div>
          ) : null}
        </Panel>

        <StatStrip
          cells={[
            {
              label: "Items",
              value: items.length,
              note: items.length ? undefined : "Add what you sell",
            },
            {
              label: "Waiting on you",
              value: waiting.filter((stall) => stall.status !== "requested")
                .length,
            },
            {
              label: "Asked to join",
              value: all.filter((stall) => stall.status === "requested").length,
            },
            {
              label: "Stalls confirmed",
              value: all.filter((stall) => stall.status === "confirmed").length,
            },
          ]}
        />

        <Panel>
          <PanelHeader
            title="Needs your attention"
            description="Invitations to answer, stalls to pay for, and requests organisers are reviewing."
            action={
              <LinkButton variant="line" size="sm" href="/vendor/stalls">
                All stalls
              </LinkButton>
            }
          />
          {stalls.isLoading ? (
            <div className="px-5 pb-5 sm:px-6">
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : waiting.length === 0 ? (
            <EmptyState
              icon={<CalendarSearch className="h-6 w-6" />}
              title="nothing waiting"
              description="When an organiser invites you, it shows up here. You can also look for events taking requests."
              action={
                <LinkButton variant="line" size="sm" href="/vendor/events">
                  Find events
                </LinkButton>
              }
            />
          ) : (
            <ul>
              {waiting.map((stall) => (
                <li key={stall.id} className="border-t-[1.5px] border-border">
                  <Link
                    href={`/vendor/stalls/${stall.id}`}
                    className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-foreground/[0.03] sm:px-6"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold">
                        {stall.event?.name}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                        {stall.stallType.name} · {ask(stall)}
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
              ))}
            </ul>
          )}
        </Panel>

        {items.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title="add what you sell"
              description="Organisers decide who to invite from your catalogue. A photo and a price for each item goes a long way."
              action={
                <LinkButton href="/vendor/catalogue/new">
                  Add your first item
                </LinkButton>
              }
            />
          </Panel>
        ) : null}
      </div>
    </div>
  );
};

export default ShopHome;
