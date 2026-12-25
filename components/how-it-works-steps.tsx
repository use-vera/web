import { FindArt, BookArt, WalkInArt, ReliveArt } from "@/components/how-it-works-art";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { HOW_IT_WORKS_STEPS, type HowItWorksStep } from "@/lib/how-it-works-content";
import { Fragment, type ComponentType } from "react";

const ART: Record<HowItWorksStep["id"], ComponentType> = {
  find: FindArt,
  book: BookArt,
  "walk-in": WalkInArt,
  relive: ReliveArt,
};

/**
 * Each step as a full poster. On a screen tall enough to hold one, they stack
 * as you scroll, each pasted over the last with a sliver left showing.
 */
const HowItWorksSteps = () => (
  <section aria-label="The steps" className="mx-auto flex max-w-[1240px] flex-col px-[clamp(16px,4vw,40px)]">
    {HOW_IT_WORKS_STEPS.map((step, index) => {
      const colours = POSTER_TONES[step.tone];
      const Art = ART[step.id];
      /* Clear of the 80px header, each a little lower so the ones under it show. */
      const stuckAt = 88 + index * 12;
      return (
        <Fragment key={step.id}>
          {/* The link's target stays put in the page; the poster itself moves while it's stuck. */}
          <span id={step.id} tabIndex={-1} className="outline-none" style={{ scrollMarginTop: stuckAt }} />
          <article
            style={{ backgroundColor: colours.bg, color: colours.fg, top: stuckAt }}
            className="mb-4 grid overflow-hidden rounded-[36px] lg:mb-6 lg:h-[600px] lg:grid-cols-2 lg:[@media(min-height:760px)]:sticky"
          >
            <div className="flex flex-col justify-between gap-6 p-[clamp(24px,4vw,56px)]">
              <h2 style={{ lineHeight: 0.88 }} className="text-[clamp(64px,9vw,136px)] font-extrabold tracking-[-0.06em]">
                {step.title}
              </h2>
              <p className="max-w-[440px] text-[clamp(18px,1.6vw,21px)] leading-normal font-medium">{step.description}</p>
            </div>
            <div aria-hidden="true" className="relative h-[440px] min-w-0 lg:h-auto">
              <Art />
            </div>
          </article>
        </Fragment>
      );
    })}
  </section>
);

export default HowItWorksSteps;
