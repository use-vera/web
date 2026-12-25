import { POSTER_TONES } from "@/components/vera/event-poster";
import { IMAGES } from "@/lib/images";
import { feeLines, ticketFeeKobo } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import Image from "next/image";

/*
 * The picture on each "how it works" poster: a piece of the real product with
 * one of the site's illustrations. All samples, so scenes and people, never
 * the name of an event that looks like a real listing.
 */

const SEARCH_WORDS = [
  { label: "comedy", tone: "pink" },
  { label: "this weekend", tone: "cream" },
  { label: "under ₦10k", tone: "green" },
] as const;

/** Someone on their phone, and what they're asking for. */
export const FindArt = () => (
  <>
    <Image
      src={IMAGES.illustrationsOnPhone}
      alt=""
      width={1000}
      height={1000}
      className="absolute -bottom-[6%] left-1/2 h-[78%] w-auto max-w-none -translate-x-1/2 lg:h-[82%]"
    />
    <div className="absolute inset-x-6 top-2 flex flex-wrap items-center justify-center gap-2 text-[clamp(20px,2vw,28px)] font-extrabold tracking-[-0.035em] lg:top-10">
      <span>show me</span>
      {SEARCH_WORDS.map((word) => (
        <span
          key={word.label}
          className="rounded-2xl px-3.5 py-1.5"
          style={{ backgroundColor: POSTER_TONES[word.tone].bg, color: POSTER_TONES[word.tone].fg }}
        >
          {word.label}
        </span>
      ))}
    </div>
  </>
);

const SAMPLE_TICKETS = 4;
const SAMPLE_PRICE_KOBO = 10_000_00;
const SAMPLE_FEE_KOBO = ticketFeeKobo(SAMPLE_PRICE_KOBO) * SAMPLE_TICKETS;
const SAMPLE_TOTAL_KOBO = SAMPLE_PRICE_KOBO * SAMPLE_TICKETS + SAMPLE_FEE_KOBO;
const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG")}`;

/** Four friends standing on the order that covers all of them, priced the way checkout prices it. */
export const BookArt = () => (
  <div className="absolute inset-0 flex flex-col items-center justify-end px-6 pb-6 lg:pb-10">
    <Image
      src={IMAGES.illustrationsFriends}
      alt=""
      width={1000}
      height={1000}
      className="relative z-10 -mb-[5%] min-h-0 w-auto flex-1 object-contain"
    />
    <div className="flex w-full max-w-[420px] shrink-0 flex-col gap-2.5 rounded-[28px] bg-[#3B1F27] px-6 py-5 text-[#F0B9C7]">
      <span className="flex justify-between gap-4 text-[15px] font-semibold">
        <span>{SAMPLE_TICKETS} × General</span>
        <span>{naira(SAMPLE_PRICE_KOBO * SAMPLE_TICKETS)}</span>
      </span>
      {feeLines(SAMPLE_FEE_KOBO, SAMPLE_TOTAL_KOBO).map((line) => (
        <span key={line.label} className="flex justify-between gap-4 text-[15px] font-semibold opacity-80">
          <span>{line.label}</span>
          <span>{naira(line.amountKobo)}</span>
        </span>
      ))}
      <span className="flex items-baseline justify-between gap-4 pt-1">
        <span className="text-[15px] font-semibold">You pay</span>
        <span className="text-[clamp(32px,3.2vw,44px)] leading-none font-extrabold tracking-[-0.045em]">
          {naira(SAMPLE_TOTAL_KOBO)}
        </span>
      </span>
    </div>
  </div>
);

/** Shades on, ticket out, already checked in. */
export const WalkInArt = () => (
  <div className="absolute inset-0 flex flex-col items-center justify-end px-6 pb-6 lg:pb-10">
    <Image
      src={IMAGES.illustrationsSunglasses}
      alt=""
      width={1000}
      height={1000}
      className="absolute top-0 left-1/2 h-[72%] w-auto max-w-none -translate-x-1/2 lg:top-[4%] lg:h-[74%]"
    />
    <div className="relative flex w-full max-w-[420px] items-center gap-5 rounded-[28px] bg-[#0F2633] p-5 text-[#F5F3EF]">
      <Image src={IMAGES.barcode} alt="" width={112} height={112} className="h-28 w-28 shrink-0 rounded-2xl bg-[#F5F3EF] p-2" />
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#15C67C] text-[#0B1D14]">
          <Check strokeWidth={3.5} className="h-5 w-5" />
        </span>
        <span className="text-[clamp(28px,2.8vw,38px)] leading-none font-extrabold tracking-[-0.045em]">you&apos;re in.</span>
        <span className="text-[15px] font-semibold text-[#8DC7EF]">General</span>
      </span>
    </div>
  </div>
);

const COMMENTS = [
  { text: "who has the video of the last song??", tone: "ink", side: "self-start" },
  { text: "me. posting it now", tone: "cream", side: "self-end" },
] as const;

/** The whole crowd, still talking about it. */
export const ReliveArt = () => (
  <>
    <Image
      src={IMAGES.illustrationsCrowd}
      alt=""
      width={876}
      height={804}
      className="absolute -bottom-[7%] left-1/2 h-[74%] w-auto max-w-none -translate-x-1/2"
    />
    <div className="absolute inset-x-6 top-0 flex flex-col gap-2 lg:top-10 lg:right-10 lg:left-0">
      {COMMENTS.map((comment) => (
        <span
          key={comment.text}
          className={cn("max-w-[85%] rounded-[22px] px-[18px] py-3 text-[17px] font-semibold", comment.side)}
          style={{ backgroundColor: POSTER_TONES[comment.tone].bg, color: POSTER_TONES[comment.tone].fg }}
        >
          {comment.text}
        </span>
      ))}
    </div>
  </>
);
