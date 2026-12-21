import PosterArt from "@/components/vera/poster-art";
import { cloudinaryVariant, type ImageVariant } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";

/**
 * Flat poster colourways, the same six as the mobile app and seeded the same
 * way, so an event wears one colour everywhere. They stay put in dark mode:
 * a poster is the event's own artwork, not part of the page's chrome.
 */
export const POSTER_TONES = {
  green: { bg: "#15C67C", fg: "#0B1D14" },
  pink: { bg: "#F0B9C7", fg: "#3B1F27" },
  yellow: { bg: "#E6C56B", fg: "#2A220C" },
  blue: { bg: "#8DC7EF", fg: "#0F2633" },
  cream: { bg: "#F5F3EF", fg: "#16150F" },
  ink: { bg: "#26251C", fg: "#F5F3EF" },
} as const;

export type PosterTone = keyof typeof POSTER_TONES;
const TONE_ORDER = Object.keys(POSTER_TONES) as PosterTone[];

/** The same event always gets the same colour (the app's hash, kept identical). */
export const toneFor = (seed: string): PosterTone => {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return TONE_ORDER[hash % TONE_ORDER.length];
};

export const toneForMember = (index: number): PosterTone => {
  return TONE_ORDER[index % TONE_ORDER.length];
};

interface EventPosterProps {
  imageUrl?: string | null;
  /** Usually the event id. */
  seed: string;
  tone?: PosterTone;
  imageVariant?: ImageVariant;
  /** For a small tile: without a picture, only the art's big shape shows. */
  close?: boolean;
  className?: string;
  /** A pill or two over the poster's top-right corner. */
  badge?: React.ReactNode;
}

/**
 * An event's poster: its artwork, or the art Vera draws for it. No words on
 * it either way, since the event's name is always beside it.
 */
const EventPoster = ({ imageUrl, seed, tone, imageVariant = "card", close = false, className, badge }: EventPosterProps) => {
  const src = cloudinaryVariant(imageUrl, imageVariant);

  return (
    <div className={cn("relative isolate overflow-hidden rounded-[28px]", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already serves sized variants.
        <img src={src} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      ) : (
        <PosterArt seed={seed} tone={tone} close={close} className="absolute inset-0 -z-10" />
      )}
      {badge ? <div className="absolute top-3 right-3 flex gap-2">{badge}</div> : null}
    </div>
  );
};

export default EventPoster;
