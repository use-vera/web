import ScrollLink from "@/components/motion/scroll-link";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { HOW_IT_WORKS_STEPS } from "@/lib/how-it-works-content";
import { cn } from "@/lib/utils";
import { ArrowDown } from "lucide-react";

/* Each step starts a little further along, like stairs. Flush on a phone, where there's no room to climb. */
const STAIRS = ["lg:col-start-1", "lg:col-start-3", "lg:col-start-5", "lg:col-start-7"];

/** The night in four words, each a poster-coloured stair that takes you to its part of the page. */
const HowItWorksHero = () => (
  <section className="relative mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)] pt-[clamp(16px,3vw,40px)] pb-[clamp(40px,6vw,80px)]">
    <h1 className="sr-only">How Vera works: find it, book it, walk in, relive it</h1>

    <ol className="grid grid-cols-1 gap-2 lg:grid-cols-12 lg:gap-3">
      {HOW_IT_WORKS_STEPS.map((step, index) => {
        const colours = POSTER_TONES[step.tone];
        return (
          <li key={step.id} className={cn("lg:col-span-6", STAIRS[index])}>
            <ScrollLink
              targetId={step.id}
              style={{ backgroundColor: colours.bg, color: colours.fg, lineHeight: 0.9 }}
              className="group flex items-center justify-between gap-4 rounded-[28px] px-[clamp(20px,2.4vw,32px)] pt-[clamp(20px,2.2vw,30px)] pb-[clamp(20px,2vw,26px)] text-[clamp(56px,8.4vw,112px)] font-extrabold tracking-[-0.055em] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground"
            >
              {step.title}
              <ArrowDown
                aria-hidden="true"
                strokeWidth={3}
                className="h-[0.36em] w-[0.36em] shrink-0 transition-transform group-hover:translate-y-1"
              />
            </ScrollLink>
          </li>
        );
      })}
    </ol>

    {/* Under the stairs, in the corner they leave empty. */}
    <p className="mt-7 max-w-[340px] text-lg leading-relaxed text-muted-foreground lg:absolute lg:bottom-[clamp(40px,6vw,80px)] lg:left-[clamp(16px,4vw,40px)] lg:mt-0 lg:max-w-[300px]">
      One night out, start to finish. Here&apos;s what happens between opening Vera and telling everyone about it.
    </p>
  </section>
);

export default HowItWorksHero;
