"use client";

import PromotedBadge from "@/components/ads/promoted-badge";
import EventPosterCard from "@/components/vera/event-poster-card";
import { countClick } from "@/lib/ads/seen-queue";
import { useCountView, useOnScreen } from "@/lib/hooks/use-ads";
import { type PublicEventApi } from "@/lib/types/event";

/** A featured event's poster card, with its views and clicks counted. */
const PromotedCard = ({ event }: { event: PublicEventApi }) => {
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  useCountView(event.adId, "featured", visible);
  const { adId } = event;

  return (
    <div ref={ref} onClick={adId ? () => countClick(adId, "featured", event._id) : undefined}>
      <EventPosterCard event={event} badge={<PromotedBadge />} />
    </div>
  );
};

export default PromotedCard;
