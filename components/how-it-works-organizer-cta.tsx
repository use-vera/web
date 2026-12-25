import { ArrowRight } from "lucide-react";
import Link from "next/link";

/** The way over to the hosts' side: one flat pink poster, all of it a link. */
const HowItWorksOrganizerCta = () => (
  <section className="mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)]">
    <Link
      href="/for-organizers"
      className="group flex flex-wrap items-end justify-between gap-8 rounded-[36px] bg-[#F0B9C7] p-[clamp(28px,5vw,64px)] text-[#3B1F27] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground"
    >
      <span style={{ lineHeight: 0.92 }} className="text-[clamp(40px,6vw,88px)] font-extrabold tracking-[-0.05em]">
        throwing something?
        <span className="block">sell it on vera.</span>
      </span>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#3B1F27] text-[#F0B9C7]">
        <ArrowRight aria-hidden="true" className="h-6 w-6 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  </section>
);

export default HowItWorksOrganizerCta;
