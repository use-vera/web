import { ART_CLOSE, ART_FULL, posterArt } from "@/lib/poster-art";
import { toneFor, type PosterTone } from "@/components/vera/event-poster";
import { cn } from "@/lib/utils";

/** The art an event wears without a picture. Fills whatever it's put in; close shows only its big shape, for small tiles. */
const PosterArt = ({ seed, tone, close = false, className }: { seed: string; tone?: PosterTone; close?: boolean; className?: string }) => {
  const art = posterArt(seed, tone ?? toneFor(seed));
  return (
    <svg
      viewBox={close ? ART_CLOSE : ART_FULL}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("block h-full w-full", className)}
      style={{ backgroundColor: art.ground }}
    >
      {(close ? art.centre : [...art.around, ...art.centre]).map((shape, index) => (
        <path key={index} d={shape.d} fill={shape.fill} transform={shape.transform} />
      ))}
    </svg>
  );
};

export default PosterArt;
