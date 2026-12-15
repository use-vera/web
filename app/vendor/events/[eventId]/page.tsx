"use client";

import { OrganizerTextarea } from "@/components/organizer/organizer-field";
import {
  DESK,
  EmptyState,
  Panel,
  PanelHeader,
  SectionLabel,
} from "@/components/organizer/organizer-primitives";
import {
  LinkButton,
  longDate,
  MoneyLine,
  naira,
  shortDate,
  Steps,
} from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useOpenEvent, useRequestStall } from "@/lib/hooks/use-vendors";
import { categoryLabel, type Stall } from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  CalendarX,
  CircleCheck,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const AskPage = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const pageQuery = useOpenEvent(eventId);
  const ask = useRequestStall(eventId);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [stallTypeId, setStallTypeId] = useState("");
  const [pitch, setPitch] = useState("");
  const [sent, setSent] = useState<Stall | null>(null);
  const page = pageQuery.data;
  const chosen = page?.stalls.find((stall) => stall.id === stallTypeId);

  const back = (
    <Link
      href="/vendor/events"
      className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Find events
    </Link>
  );

  if (pageQuery.isError) {
    return (
      <div className={DESK}>
        <div className="flex flex-col gap-6 pt-[clamp(16px,2.4vw,32px)]">
          {back}
          <Panel>
            <EmptyState
              icon={<CalendarX className="h-6 w-6" />}
              title="not taking requests"
              description="This event isn't taking requests from vendors any more, or it doesn't exist."
              action={
                <LinkButton href="/vendor/events">See other events</LinkButton>
              }
            />
          </Panel>
        </div>
      </div>
    );
  }
  if (!page) {
    return (
      <div className={DESK}>
        <Skeleton className="mt-8 h-96 w-full rounded-[28px]" />
      </div>
    );
  }

  const { event } = page;
  const image = cloudinaryVariant(event.imageUrl, "card");

  const send = async () => {
    try {
      setSent(await ask.mutateAsync({ stallTypeId, pitch: pitch.trim() }));
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't send your request."));
    }
  };

  return (
    <div className={DESK}>
      <div className="flex flex-col gap-6 pt-[clamp(16px,2.4vw,32px)] pb-12">
        {step < 2 ? back : null}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt=""
              className="h-20 w-20 shrink-0 rounded-[22px] object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(26px,3.2vw,40px)] leading-none font-extrabold">
              {event.name}
            </h1>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              {[
                longDate(event.startsAt),
                event.city,
                page.hostName ? `by ${page.hostName}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </header>

        {page.stallId && step < 2 ? (
          <Panel>
            <EmptyState
              icon={<CircleCheck className="h-6 w-6" />}
              title="you're already in"
              description="You already have an invitation, a request or a stall at this event."
              action={
                <LinkButton href={`/vendor/stalls/${page.stallId}`}>
                  See your stall
                </LinkButton>
              }
            />
          </Panel>
        ) : (
          <>
            <Steps
              steps={["Choose a stall", "Review", "Sent"]}
              current={step}
            />

            {step === 0 ? (
              <>
                <Panel>
                  <PanelHeader
                    title="Which stall?"
                    description={`Ask and pay by ${shortDate(event.payBy)}. You only pay if the organiser approves.`}
                  />
                  <div
                    className="grid gap-3 border-t-[1.5px] border-border p-5 sm:grid-cols-2 sm:p-6"
                    role="radiogroup"
                    aria-label="Stall"
                  >
                    {page.stalls.map((stall) => {
                      const full = stall.left <= 0;
                      const selected = stall.id === stallTypeId;
                      return (
                        <button
                          key={stall.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={full}
                          onClick={() => setStallTypeId(stall.id)}
                          className={cn(
                            "flex cursor-pointer flex-col items-start gap-1.5 rounded-[22px] border-[1.5px] p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                            selected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border hover:border-foreground",
                          )}
                        >
                          <span className="flex w-full items-start justify-between gap-3">
                            <span className="text-[15px] font-bold">
                              {stall.name}
                            </span>
                            <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                              {stall.feeKobo > 0
                                ? naira(stall.vendorPaysKobo)
                                : "Free"}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "text-[13px]",
                              selected ? "opacity-80" : "text-muted-foreground",
                            )}
                          >
                            {categoryLabel(stall.category)} ·{" "}
                            {full ? "All taken" : `${stall.left} left`}
                          </span>
                          {stall.includes ? (
                            <span
                              className={cn(
                                "text-[13px]",
                                selected
                                  ? "opacity-80"
                                  : "text-muted-foreground",
                              )}
                            >
                              {stall.includes}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </Panel>
                <Panel>
                  <PanelHeader
                    title="Your pitch"
                    description="Optional, but it helps. What you'd bring, and why their guests would love it."
                  />
                  <div className="border-t-[1.5px] border-border p-5 sm:p-6">
                    <label className="flex flex-col">
                      <SectionLabel>Pitch</SectionLabel>
                      <OrganizerTextarea
                        rows={4}
                        maxLength={600}
                        value={pitch}
                        onChange={(event) => setPitch(event.target.value)}
                        placeholder="We've done suya at three festivals this year. We bring our own grills and can serve 200 people an hour."
                      />
                      <span className="mt-1.5 text-right text-xs text-muted-foreground tabular-nums">
                        {pitch.length}/600
                      </span>
                    </label>
                  </div>
                </Panel>
                <div className="flex justify-end">
                  <Button
                    variant="ink"
                    size="lg"
                    disabled={!chosen}
                    onClick={() => setStep(1)}
                  >
                    Review your request
                  </Button>
                </div>
              </>
            ) : null}

            {step === 1 && chosen ? (
              <>
                <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                  The organiser sees your shop, your catalogue and this. Nothing
                  is sent until you press Send.
                </p>
                <div className="grid gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
                  <Panel>
                    <div className="flex flex-col gap-3 px-5 py-5 sm:px-6">
                      <MoneyLine label="Stall" value={chosen.name} />
                      {chosen.includes ? (
                        <MoneyLine label="Includes" value={chosen.includes} />
                      ) : null}
                      <MoneyLine
                        label="If approved, pay by"
                        value={shortDate(event.payBy)}
                      />
                      {pitch.trim() ? (
                        <div className="rounded-[18px] border-[1.5px] border-border p-4 text-[15px] leading-relaxed whitespace-pre-line">
                          {pitch.trim()}
                        </div>
                      ) : null}
                    </div>
                  </Panel>
                  <Panel>
                    <PanelHeader title="If you're approved" />
                    <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
                      {chosen.feeKobo > 0 ? (
                        <>
                          <MoneyLine
                            label="Stall fee, to the organiser"
                            value={naira(chosen.feeKobo)}
                          />
                          <MoneyLine
                            label="Vera's fee (5% + ₦100)"
                            value={naira(chosen.veraFeeKobo)}
                          />
                          <MoneyLine
                            label="You pay"
                            value={naira(chosen.vendorPaysKobo)}
                            strong
                          />
                        </>
                      ) : (
                        <MoneyLine label="A free stall" value="₦0" strong />
                      )}
                    </div>
                  </Panel>
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                  <Button variant="line" size="lg" onClick={() => setStep(0)}>
                    Back to edit
                  </Button>
                  <Button
                    variant="ink"
                    size="lg"
                    onClick={send}
                    loading={ask.isPending}
                  >
                    Send request
                  </Button>
                </div>
              </>
            ) : null}

            {step === 2 && sent ? (
              <Panel>
                <div className="flex flex-col gap-6 p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-[16px]"
                      style={{
                        backgroundColor: POSTER_TONES.green.bg,
                        color: POSTER_TONES.green.fg,
                      }}
                    >
                      <CircleCheck className="h-6 w-6" />
                    </span>
                    <h2 className="text-[24px] leading-tight font-extrabold lowercase">
                      request sent.
                    </h2>
                  </div>
                  <ol className="flex flex-col gap-4">
                    {[
                      {
                        icon: Bell,
                        text: "The organiser has been told. You'll hear back when they approve or decline.",
                      },
                      {
                        icon: CreditCard,
                        text:
                          sent.price.feeKobo > 0
                            ? `If they approve, you pay ${naira(sent.price.totalKobo)} by ${shortDate(sent.payBy)}. The stall is yours once you've paid.`
                            : "If they approve, the stall is yours straight away.",
                      },
                      {
                        icon: CalendarClock,
                        text: `If they don't decide by ${shortDate(sent.payBy)}, the request closes.`,
                      },
                    ].map((line) => (
                      <li
                        key={line.text}
                        className="flex items-start gap-3 text-[15px] leading-relaxed"
                      >
                        <line.icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                        {line.text}
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-2">
                    <LinkButton href={`/vendor/stalls/${sent.id}`}>
                      See your request
                    </LinkButton>
                    <LinkButton variant="line" href="/vendor/events">
                      Find more events
                    </LinkButton>
                  </div>
                </div>
              </Panel>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};

export default AskPage;
