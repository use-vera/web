"use client";

import BannerFace from "@/components/ads/banner-face";
import { countClick } from "@/lib/ads/seen-queue";
import { useBanners, useCountView, useOnScreen } from "@/lib/hooks/use-ads";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";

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

/** A mouse has to move this far before it's a drag and not a click. */
const DRAG_PX = 6;
/** How long after the last movement the track counts as still. */
const STILL_MS = 120;

/**
 * Promoted events in a row that slides: swiped on a phone, dragged or
 * scrolled sideways with a mouse, or moved with the arrows. Moves on by
 * itself every few seconds while it's on screen, and waits while someone is
 * pointing at it or tabbing through it. Nothing shows when nobody has bought
 * one.
 */
const PromotedBanners = ({ className }: { className?: string }) => {
  const bannersQuery = useBanners();
  const banners = bannersQuery.data?.items ?? [];

  return banners.length ? (
    <Banners banners={banners} seconds={bannersQuery.data?.rotateSeconds ?? 10} className={className} />
  ) : null;
};

const ARROW =
  "flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-border text-foreground transition-colors hover:border-foreground";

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
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  /* Letting go of a drag over a banner would otherwise open it. */
  const dragged = useRef(false);
  const still = useRef(0);

  const count = banners.length;
  const shown = index % count;
  const moving = count > 1 && !paused && !reducedMotion;
  useCountView(banners[shown].adId, "banner", visible);

  /* One slide and the gap after it. */
  const step = () => {
    const [first, second] = track.current?.children ?? [];
    return first && second ? (second as HTMLElement).offsetLeft - (first as HTMLElement).offsetLeft : 0;
  };

  const slideTo = useCallback(
    (position: number, smooth = true) =>
      track.current?.scrollTo({ left: position * step(), behavior: smooth && !reducedMotion ? "smooth" : "instant" }),
    [reducedMotion],
  );

  /* The first banner is there again after the last, so going round carries on
     the same way. Once it's still, it's swapped for the real first one. */
  const next = useCallback(() => slideTo(shown + 1), [shown, slideTo]);
  const previous = () => {
    if (shown > 0) {
      slideTo(shown - 1);
      return;
    }
    slideTo(count, false);
    window.requestAnimationFrame(() => slideTo(count - 1));
  };

  const onScroll = () => {
    const position = Math.round((track.current?.scrollLeft ?? 0) / (step() || 1));
    setIndex(position % count);
    window.clearTimeout(still.current);
    still.current = window.setTimeout(() => {
      if (position === count && !drag.current) slideTo(0, false);
    }, STILL_MS);
  };
  useEffect(() => () => window.clearTimeout(still.current), []);

  useEffect(() => {
    if (!moving || held || !visible) return;
    const timer = window.setTimeout(next, seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [held, moving, next, seconds, visible]);

  /* Touch and trackpads scroll it by themselves; a mouse needs this. */
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || count < 2) return;
    drag.current = { x: event.clientX, from: event.currentTarget.scrollLeft, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    const by = event.clientX - from.x;
    if (!from.moved) {
      if (Math.abs(by) < DRAG_PX) return;
      from.moved = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.style.scrollSnapType = "none";
    }
    event.currentTarget.scrollLeft = from.from - by;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    if (!from?.moved) return;
    const node = event.currentTarget;
    const width = step() || 1;
    /* A short flick is enough to move on; it needn't be dragged halfway. */
    const by = event.clientX - from.x;
    const start = Math.round(from.from / width);
    const to = Math.abs(by) > width * 0.12 ? start - Math.sign(by) : start;
    slideTo(Math.max(0, Math.min(count, to)));
    window.setTimeout(() => (node.style.scrollSnapType = ""), reducedMotion ? 0 : 600);
  };

  return (
    <section
      ref={ref}
      aria-label="Promoted events"
      aria-roledescription="carousel"
      className={cn("flex flex-col gap-3.5", className)}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={track}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (!dragged.current) return;
          dragged.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain rounded-[22px] [scrollbar-width:none] md:rounded-[32px] [&::-webkit-scrollbar]:hidden"
      >
        {(count > 1 ? [...banners, banners[0]] : banners).map((banner, position) => {
          const again = position === count;
          return (
            <Link
              key={again ? "again" : banner.adId}
              href={`/events/${banner.eventId}`}
              onClick={() => countClick(banner.adId, "banner", banner.eventId)}
              draggable={false}
              /* Only the one on show can be tabbed to or read out. */
              tabIndex={position === shown ? undefined : -1}
              aria-hidden={position === shown ? undefined : true}
              className="group block w-full shrink-0 snap-start select-none"
            >
              <BannerFace banner={banner} />
            </Link>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <button type="button" aria-label="Previous promoted event" onClick={previous} className={cn(ARROW, "max-md:hidden")}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1">
            {banners.map((item, position) => (
              <button
                key={item.adId}
                type="button"
                aria-label={`Show ${item.eventName}`}
                aria-current={position === shown}
                onClick={() => slideTo(position)}
                className="flex h-6 min-w-6 cursor-pointer items-center justify-center"
              >
                <span
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none",
                    position === shown ? "w-6 bg-foreground" : "w-1.5 bg-border",
                  )}
                />
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next promoted event" onClick={next} className={cn(ARROW, "max-md:hidden")}>
            <ChevronRight className="h-4 w-4" />
          </button>
          {reducedMotion ? null : (
            <button
              type="button"
              aria-label={paused ? "Keep moving" : "Stop moving"}
              onClick={() => setPaused(!paused)}
              className="flex h-6 w-6 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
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
