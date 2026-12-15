"use client";

import { OrganizerTextarea } from "@/components/organizer/organizer-field";
import { EmptyState, ErrorState, Panel, PanelHeader, SectionLabel } from "@/components/organizer/organizer-primitives";
import { LinkButton, longDate, MoneyLine, naira, shortDate, Steps, VendorLogo } from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useOrganizerEvent } from "@/lib/hooks/use-organizer";
import { useInviteVendor, useStallPlan, useVendorProfile } from "@/lib/hooks/use-vendors";
import { categoryLabel, type Stall } from "@/lib/types/vendors";
import { cn } from "@/lib/utils";
import { ArrowLeft, Bell, CalendarClock, CircleCheck, ClipboardList, CreditCard } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const InvitePage = () => {
  const { eventId, vendorId } = useParams<{ eventId: string; vendorId: string }>();
  const planQuery = useStallPlan(eventId);
  const profile = useVendorProfile(vendorId);
  const eventQuery = useOrganizerEvent(eventId);
  const invite = useInviteVendor(eventId);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [stallTypeId, setStallTypeId] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<Stall | null>(null);

  const plan = planQuery.data;
  const vendor = profile.data?.vendor;
  const eventName = eventQuery.data?.event.name ?? "your event";
  const chosen = plan?.types.find((type) => type.id === stallTypeId);
  const back = `/organizer/vendors/${vendorId}?event=${eventId}`;

  if (planQuery.isError || profile.isError) {
    return <ErrorState message="Couldn't load this invitation." onRetry={() => (planQuery.refetch(), profile.refetch())} />;
  }
  if (!plan || !vendor) {
    return <Skeleton className="h-96 w-full rounded-[28px]" />;
  }
  if (!plan.planned) {
    return (
      <Panel>
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="plan your stalls first"
          description="Invitations offer a kind of stall at a price, so decide your stalls before inviting anyone."
          action={<LinkButton href={`/organizer/events/${eventId}/vendors/plan`}>Plan your stalls</LinkButton>}
        />
      </Panel>
    );
  }

  const send = async () => {
    try {
      const stall = await invite.mutateAsync({ vendorId, stallTypeId, note: note.trim() });
      setSent(stall);
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't send the invitation."));
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-4">
        {step < 2 ? (
          <Link
            href={back}
            className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {vendor.name}
          </Link>
        ) : null}
        <div className="flex items-center gap-4">
          <VendorLogo vendor={vendor} className="h-14 w-14 rounded-[18px]" />
          <h2 className="text-[clamp(26px,3.2vw,40px)] leading-none font-extrabold lowercase">
            invite <span className="text-primary">{vendor.name.toLowerCase()}.</span>
          </h2>
        </div>
        <Steps steps={["Choose the stall", "Review", "Sent"]} current={step} />
      </div>

      {step === 0 ? (
        <>
          <Panel>
            <PanelHeader title="Which stall?" description={`What you're offering ${vendor.name} at ${eventName}.`} />
            <div className="grid gap-3 border-t-[1.5px] border-border p-5 sm:grid-cols-2 sm:p-6" role="radiogroup" aria-label="Stall">
              {plan.types.map((type) => {
                const full = type.left <= 0;
                const selected = type.id === stallTypeId;
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={full}
                    onClick={() => setStallTypeId(type.id)}
                    className={cn(
                      "flex cursor-pointer flex-col items-start gap-1.5 rounded-[22px] border-[1.5px] p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      selected ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground",
                    )}
                  >
                    <span className="text-[15px] font-bold">{type.name}</span>
                    <span className={cn("text-[13px]", selected ? "opacity-80" : "text-muted-foreground")}>
                      {categoryLabel(type.category)} · {type.feeKobo > 0 ? `${naira(type.feeKobo)} to you` : "Free"} ·{" "}
                      {full ? "All taken" : `${type.left} left`}
                    </span>
                    {type.includes ? <span className={cn("text-[13px]", selected ? "opacity-80" : "text-muted-foreground")}>{type.includes}</span> : null}
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel>
            <PanelHeader title="A note for them" description="Optional. Why you'd like them there, or where they'd be." />
            <div className="border-t-[1.5px] border-border p-5 sm:p-6">
              <label className="flex flex-col">
                <SectionLabel>Note</SectionLabel>
                <OrganizerTextarea
                  rows={4}
                  maxLength={600}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="We'd love your suya by the main stage. Doors open at 6pm."
                />
                <span className="mt-1.5 text-right text-xs text-muted-foreground tabular-nums">{note.length}/600</span>
              </label>
            </div>
          </Panel>
          <div className="flex justify-end">
            <Button variant="ink" size="lg" disabled={!chosen} onClick={() => setStep(1)}>
              Review the invitation
            </Button>
          </div>
        </>
      ) : null}

      {step === 1 && chosen ? (
        <>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            This is what {vendor.name} will see. Nothing is sent until you press Send.
          </p>
          <div className="grid gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
            <Panel>
              <div className="p-5 sm:p-6" style={{ backgroundColor: POSTER_TONES.green.bg, color: POSTER_TONES.green.fg }}>
                <p className="text-[13px] font-semibold opacity-80">You&apos;re invited to sell at</p>
                <p className="mt-1 text-[24px] leading-tight font-extrabold">{eventName}</p>
                {plan.eventStartsAt ? <p className="mt-1 text-[15px] font-semibold opacity-80">{longDate(plan.eventStartsAt)}</p> : null}
              </div>
              <div className="flex flex-col gap-3 px-5 py-5 sm:px-6">
                <MoneyLine label="Stall" value={chosen.name} />
                {chosen.includes ? <MoneyLine label="Includes" value={chosen.includes} /> : null}
                <MoneyLine label="Accept and pay by" value={shortDate(plan.payBy ?? plan.eventStartsAt)} />
                {note.trim() ? (
                  <div className="rounded-[18px] border-[1.5px] border-border p-4 text-[15px] leading-relaxed whitespace-pre-line">{note.trim()}</div>
                ) : null}
              </div>
            </Panel>
            <Panel>
              <PanelHeader title="The money" />
              <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
                {chosen.feeKobo > 0 ? (
                  <>
                    <MoneyLine label="Stall fee" value={naira(chosen.feeKobo)} />
                    <MoneyLine label="Vera's fee (5% + ₦100)" value={naira(chosen.veraFeeKobo)} />
                    <MoneyLine label="They pay" value={naira(chosen.vendorPaysKobo)} strong />
                    <hr className="my-1 border-border" />
                    <MoneyLine label="You receive, after the event" value={naira(chosen.feeKobo)} strong />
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
            <Button variant="ink" size="lg" onClick={send} loading={invite.isPending}>
              Send invitation
            </Button>
          </div>
        </>
      ) : null}

      {step === 2 && sent ? (
        <Panel>
          <div className="flex flex-col gap-6 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-[16px]" style={{ backgroundColor: POSTER_TONES.green.bg, color: POSTER_TONES.green.fg }}>
                <CircleCheck className="h-6 w-6" />
              </span>
              <h3 className="text-[24px] leading-tight font-extrabold lowercase">invitation sent.</h3>
            </div>
            <ol className="flex flex-col gap-4">
              {[
                { icon: Bell, text: `${vendor.name} has been told, by notification and in their Vera inbox.` },
                {
                  icon: CreditCard,
                  text:
                    sent.price.feeKobo > 0
                      ? `If they accept, they pay ${naira(sent.price.totalKobo)} by ${shortDate(sent.payBy)}. The stall is theirs once they've paid.`
                      : "If they accept, the stall is theirs straight away.",
                },
                { icon: CalendarClock, text: `If they don't answer by ${shortDate(sent.payBy)}, the invitation closes and the stall stays free for someone else.` },
              ].map((line) => (
                <li key={line.text} className="flex items-start gap-3 text-[15px] leading-relaxed">
                  <line.icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  {line.text}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <LinkButton href={`/organizer/events/${eventId}/vendors/stalls/${sent.id}`}>See the invitation</LinkButton>
              <LinkButton variant="line" href={`/organizer/vendors?event=${eventId}`}>
                Invite someone else
              </LinkButton>
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  );
};

export default InvitePage;
