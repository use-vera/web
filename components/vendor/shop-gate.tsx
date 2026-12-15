"use client";

import { DESK, ErrorState } from "@/components/organizer/organizer-primitives";
import { LinkButton } from "@/components/organizer/vendors/vendor-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { useMyShop } from "@/lib/hooks/use-vendors";
import { CalendarSearch, ShoppingBag, Store } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const SETUP = "/vendor/setup";

const STEPS = [
  {
    icon: Store,
    tone: "green" as const,
    title: "Set up your shop",
    body: "Your name, what you sell, a logo and a few photos. This is what organisers see.",
  },
  {
    icon: ShoppingBag,
    tone: "yellow" as const,
    title: "Add what you sell",
    body: "Each item with a photo, a price and its options, so organisers know what you'd bring.",
  },
  {
    icon: CalendarSearch,
    tone: "blue" as const,
    title: "Get a stall",
    body: "Accept invitations from organisers, or ask to join events that take requests. Pay, and the stall is yours.",
  },
];

/* Before someone has a shop, every vendor page explains the first step instead. */
const Welcome = () => (
  <div className={DESK}>
    <div className="grid gap-8 py-[clamp(24px,4vw,56px)] lg:grid-cols-[1.1fr_1fr] lg:gap-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-[clamp(34px,4.6vw,60px)] leading-none font-extrabold lowercase">
          sell at <span className="text-primary">events.</span>
        </h1>
        <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
          Food, drinks, fashion, art, beauty or a service: bring it to events on
          Vera and sell to the people with tickets. Setting up is free; you pay
          for a stall only when you take one.
        </p>
        <div>
          <LinkButton href={SETUP} size="lg">
            <Store className="h-4 w-4" />
            Set up your shop
          </LinkButton>
        </div>
      </div>
      <ol className="flex flex-col gap-3">
        {STEPS.map((step) => (
          <li
            key={step.title}
            className="flex gap-4 rounded-[22px] p-4"
            style={{
              backgroundColor: POSTER_TONES[step.tone].bg,
              color: POSTER_TONES[step.tone].fg,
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
  </div>
);

export const ShopGate = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const shop = useMyShop();
  if (pathname === SETUP) {
    return children;
  }
  if (shop.isError) {
    return (
      <div className={DESK}>
        <ErrorState
          message="Couldn't load your shop."
          onRetry={() => shop.refetch()}
        />
      </div>
    );
  }
  if (shop.isLoading) {
    return (
      <div className={DESK}>
        <Skeleton className="mt-8 h-48 w-full rounded-[28px]" />
      </div>
    );
  }
  return shop.data ? children : <Welcome />;
};
