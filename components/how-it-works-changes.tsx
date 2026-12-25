import DisplayHeading from "@/components/vera/display-heading";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { HOW_IT_WORKS_CHANGES } from "@/lib/how-it-works-content";

/** The ink band: what you can still do after you've bought a ticket. */
const HowItWorksChanges = () => (
  <section className="dark bg-background text-foreground" aria-labelledby="plans-change">
    <div className="mx-auto flex max-w-[1240px] flex-col gap-[clamp(36px,5vw,64px)] px-[clamp(16px,4vw,40px)] py-[clamp(64px,8vw,120px)]">
      <DisplayHeading id="plans-change" lead="plans change." accent="tickets can too." breakBeforeAccent />
      <dl className="grid gap-x-[clamp(32px,6vw,96px)] gap-y-[clamp(32px,4vw,56px)] md:grid-cols-2">
        {HOW_IT_WORKS_CHANGES.map((change) => (
          <div key={change.question} className="flex flex-col gap-3">
            <dt
              style={{ color: POSTER_TONES[change.tone].bg, lineHeight: 1 }}
              className="text-[clamp(28px,3vw,42px)] font-extrabold tracking-[-0.045em]"
            >
              {change.question}
            </dt>
            <dd className="max-w-[440px] text-lg leading-relaxed text-foreground/80">{change.answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default HowItWorksChanges;
