"use client";

import BannerFace from "@/components/ads/banner-face";
import { countClick } from "@/lib/ads/seen-queue";
import { useBanners, useCountView, useOnScreen } from "@/lib/hooks/use-ads";
import { cn } from "@/lib/utils";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const useReducedMotion = () =>
  useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

/**
 * Promoted events, one at a time: the picture beside a flat panel in the
 * event's own poster colour, so it reads as one of Vera's posters. Moves on
 * every few seconds while it's on screen, and waits while someone is
 * pointing at it or tabbing through it. Nothing shows when nobody has
 * bought one.
 */
const PromotedBanners = ({ className }: { className?: string }) => {
  const bannersQuery = useBanners();
  const banners = bannersQuery.data?.items ?? [];

  return banners.length ? (
    <Banners banners={banners} seconds={bannersQuery.data?.rotateSeconds ?? 10} className={className} />
  ) : null;
};

const Banners = ({
  banners,
  seconds,
  className,
}: {
  banners: NonNullable<ReturnType<typeof useBanners>["data"]>["items"];
  seconds: number;
  className?: string;
}) => {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLElement>();

  const count = banners.length;
  const shown = index % count;
  const banner = banners[shown];
  const moving = count > 1 && !paused && !reducedMotion;
  useCountView(banner.adId, "banner", visible);

  useEffect(() => {
    if (!moving || held || !visible) return;
    const timer = window.setTimeout(() => setIndex((shown + 1) % count), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [count, held, moving, seconds, shown, visible]);

  return (
    <section
      ref={ref}
      aria-label="Promoted events"
      className={cn("flex flex-col gap-3.5", className)}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Link href={`/events/${banner.eventId}`} onClick={() => countClick(banner.adId, "banner", banner.eventId)} className="group block">
        <BannerFace banner={banner} />
      </Link>

      {count > 1 ? (
        <div className="flex items-center justify-center gap-1">
          {banners.map((item, position) => (
            <button
              key={item.adId}
              type="button"
              aria-label={`Show ${item.eventName}`}
              aria-current={position === shown}
              onClick={() => setIndex(position)}
              className="flex h-6 min-w-6 cursor-pointer items-center justify-center"
            >
              <span
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  position === shown ? "w-6 bg-foreground" : "w-1.5 bg-border",
                )}
              />
            </button>
          ))}
          {reducedMotion ? null : (
            <button
              type="button"
              aria-label={paused ? "Keep moving" : "Stop moving"}
              onClick={() => setPaused(!paused)}
              className="ml-1 flex h-6 w-6 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
};

export default PromotedBanners;
