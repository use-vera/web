import PromotedBadge from "@/components/ads/promoted-badge";
import { dayLabel, shortWhen } from "@/components/vera/event-format";
import { POSTER_TONES, toneFor } from "@/components/vera/event-poster";
import type { BannerApi } from "@/lib/types/ads";
import { ArrowRight } from "lucide-react";

/** How a banner looks: the picture beside a flat panel in the event's poster colour. */
const BannerFace = ({
  banner,
}: {
  banner: Pick<BannerApi, "eventId" | "imageUrl" | "eventName" | "startsAt" | "venueName" | "city">;
}) => {
  /* Cream is the page's own colour, so those go dark instead of disappearing. */
  const tone = toneFor(banner.eventId);
  const colours = POSTER_TONES[tone === "cream" ? "ink" : tone];

  return (
    <span
      className="@container block overflow-hidden rounded-[32px]"
      style={{ backgroundColor: colours.bg, color: colours.fg }}
    >
      <span className="grid @2xl:grid-cols-[1.7fr_1fr]">
        <span className="relative block aspect-[2/1] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already serves it. */}
          <img key={banner.imageUrl} src={banner.imageUrl} alt="" className="h-full w-full object-cover" />
        </span>
        <span className="flex min-w-0 flex-col justify-between gap-5 p-[clamp(18px,3cqw,34px)]">
          <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            {[dayLabel(banner.startsAt), shortWhen(banner.startsAt).split(" ")[1]].filter(Boolean).join(", ")}
            {/* Beside the words, never over the artwork. */}
            <PromotedBadge colours={{ bg: colours.fg, fg: colours.bg }} />
          </span>
          <span className="flex flex-col gap-2">
            <span
              style={{ lineHeight: 0.95 }}
              className="line-clamp-3 text-[clamp(26px,4cqw,46px)] font-extrabold tracking-[-0.045em] break-words"
            >
              {banner.eventName}
            </span>
            <span className="text-[15px] font-semibold">{banner.venueName || banner.city}</span>
          </span>
          <span className="flex items-center gap-2 text-[15px] font-bold">
            See the event
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
      </span>
    </span>
  );
};

export default BannerFace;
