import PromotedBadge from "@/components/ads/promoted-badge";
import { dayLabel, shortWhen } from "@/components/vera/event-format";
import { POSTER_TONES, toneFor } from "@/components/vera/event-poster";
import type { BannerApi } from "@/lib/types/ads";
import { ArrowRight } from "lucide-react";

/**
 * How a banner looks: the picture beside a flat panel in the event's poster
 * colour, on a phone too, where it has to leave room for the rest of the page.
 */
const BannerFace = ({
  banner,
}: {
  banner: Pick<BannerApi, "eventId" | "imageUrl" | "eventName" | "startsAt" | "venueName" | "city">;
}) => {
  /* Cream is the page's own colour, so those go dark instead of disappearing. */
  const tone = toneFor(banner.eventId);
  const colours = POSTER_TONES[tone === "cream" ? "ink" : tone];

  const when = [dayLabel(banner.startsAt), shortWhen(banner.startsAt).split(" ")[1]].filter(Boolean).join(", ");

  return (
    <span
      className="@container block h-full overflow-hidden rounded-[22px] @2xl:rounded-[32px]"
      style={{ backgroundColor: colours.bg, color: colours.fg }}
    >
      <span className="grid h-full grid-cols-[1.38fr_1fr] @4xl:grid-cols-[1fr_1.3fr]">
        {/* At least 2:1, and as tall as the words beside it when a long name needs more room. */}
        <span className="relative block overflow-hidden">
          <span className="block aspect-[2/1] w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already serves it. */}
          <img key={banner.imageUrl} draggable={false} src={banner.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </span>
        <span className="flex min-w-0 flex-col justify-between gap-2 p-[clamp(11px,3cqw,34px)] @2xl:gap-5">
          <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span className="hidden @2xl:inline">{when}</span>
            {/* Beside the words, never over the artwork. */}
            <PromotedBadge
              colours={{ bg: colours.fg, fg: colours.bg }}
              className="h-5 px-2 text-[10px] @2xl:h-7 @2xl:px-3 @2xl:text-xs"
            />
          </span>
          <span className="flex flex-col gap-0.5 @2xl:gap-2">
            <span className="line-clamp-2 text-[clamp(17px,4cqw,46px)] leading-[1.05] font-extrabold tracking-[-0.045em] break-words @2xl:line-clamp-3 @2xl:leading-[0.95]">
              {banner.eventName}
            </span>
            <span className="truncate text-xs font-semibold @2xl:hidden">{when}</span>
            <span className="hidden text-[15px] font-semibold @2xl:block">{banner.venueName || banner.city}</span>
          </span>
          <span className="hidden items-center gap-2 text-[15px] font-bold @2xl:flex">
            See the event
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
      </span>
    </span>
  );
};

export default BannerFace;
