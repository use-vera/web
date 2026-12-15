"use client";

import { buttonVariants } from "@/components/ui/button";
import {
  POSTER_TONES,
  toneFor,
  type PosterTone,
} from "@/components/vera/event-poster";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { formatNairaAmount } from "@/lib/format-currency";
import { STAGE_LABELS, toNaira, type StallStatus } from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps } from "react";

/** Naira from kobo, never "Free" (a ₦0 fee is still a number). */
export const naira = (kobo: number) => formatNairaAmount(toNaira(kobo));

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

/** A vendor's logo, or their initials on their own poster colour. */
export const VendorLogo = ({
  vendor,
  className,
}: {
  vendor: { id: string; name: string; logoUrl: string };
  className?: string;
}) => {
  const tone = toneFor(vendor.id);
  const src = cloudinaryVariant(vendor.logoUrl, "thumb");
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        className={cn(
          "h-12 w-12 shrink-0 rounded-[16px] object-cover",
          className,
        )}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] text-[15px] font-extrabold",
        tone === "cream" && "ring-1 ring-border ring-inset",
        className,
      )}
      style={{
        backgroundColor: POSTER_TONES[tone].bg,
        color: POSTER_TONES[tone].fg,
      }}
    >
      {initials(vendor.name) || "V"}
    </span>
  );
};

const STAGE_TONES: Record<StallStatus, PosterTone> = {
  invited: "blue",
  requested: "yellow",
  awaiting_payment: "pink",
  confirmed: "green",
  declined: "cream",
  expired: "cream",
  withdrawn: "cream",
  removed: "cream",
  cancelled: "cream",
};

/** Where a stall stands, on a flat colour. */
export const StageBadge = ({
  status,
  className,
  labels = STAGE_LABELS,
}: {
  status: StallStatus;
  className?: string;
  /** The words for each stage: the organiser's by default, or the vendor's. */
  labels?: Record<StallStatus, string>;
}) => {
  const tone = STAGE_TONES[status];
  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs font-bold whitespace-nowrap",
        tone === "cream" && "ring-1 ring-border ring-inset",
        className,
      )}
      style={{
        backgroundColor: POSTER_TONES[tone].bg,
        color: POSTER_TONES[tone].fg,
      }}
    >
      {labels[status]}
    </span>
  );
};

/** One line of a money breakdown. */
export const MoneyLine = ({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) => (
  <div
    className={cn(
      "flex items-baseline justify-between gap-4",
      strong ? "text-[15px] font-bold" : "text-[13px]",
    )}
  >
    <span className={strong ? undefined : "text-muted-foreground"}>
      {label}
    </span>
    <span className="font-semibold tabular-nums">{value}</span>
  </div>
);

/** A numbered step in a flow, so the organiser always knows where they are. */
export const Steps = ({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) => (
  <ol className="flex flex-wrap items-center gap-2" aria-label="Steps">
    {steps.map((step, index) => {
      const state =
        index < current ? "done" : index === current ? "current" : "next";
      return (
        <li
          key={step}
          className="flex items-center gap-2"
          aria-current={state === "current" ? "step" : undefined}
        >
          <span
            className={cn(
              "flex h-8 items-center gap-2 rounded-full border-[1.5px] px-3 text-[13px] font-semibold",
              state === "current" &&
                "border-foreground bg-foreground text-background",
              state === "done" && "border-foreground text-foreground",
              state === "next" && "border-border text-muted-foreground",
            )}
          >
            <span className="tabular-nums">{index + 1}</span>
            {step}
          </span>
          {index < steps.length - 1 ? (
            <span aria-hidden="true" className="h-px w-4 bg-border" />
          ) : null}
        </li>
      );
    })}
  </ol>
);

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));

export const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

/** A link drawn as one of the app's buttons. */
export const LinkButton = ({
  variant = "ink",
  size = "default",
  className,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: "ink" | "line" | "default";
  size?: "default" | "sm" | "lg";
}) => (
  <Link
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  />
);
