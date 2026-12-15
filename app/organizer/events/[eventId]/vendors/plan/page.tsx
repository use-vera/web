"use client";

import { AmountField } from "@/components/organizer/amount-field";
import { OrganizerField } from "@/components/organizer/organizer-field";
import { ErrorState, FieldError, IssueSummary, Panel, PanelHeader, SectionLabel, SELECT_FIELD, Switch } from "@/components/organizer/organizer-primitives";
import { longDate, MoneyLine, naira, Steps } from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useSaveStallPlan, useStallPlan } from "@/lib/hooks/use-vendors";
import { categoryLabel, VENDOR_CATEGORIES, type StallPlan, type VendorCategory } from "@/lib/types/vendors";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

/* Vera's fee on a stall, as v2 works it out: 5% of the fee plus ₦100. */
const veraFee = (feeKobo: number) => (feeKobo > 0 ? Math.floor((feeKobo * 500 + 5_000) / 10_000) + 10_000 : 0);

interface Draft {
  key: string;
  id?: string;
  name: string;
  category: VendorCategory;
  fee: string; // naira, digits only
  quantity: string;
  includes: string;
  locked: boolean; // vendors are already invited to it or holding one
}

let nextKey = 0;
const newDraft = (category: VendorCategory = "food"): Draft => ({
  key: `new-${(nextKey += 1)}`,
  name: "",
  category,
  fee: "",
  quantity: "10",
  includes: "",
  locked: false,
});

const toDateInput = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

/* A week before the event, or the day before if it's sooner. */
const defaultPayBy = (eventStartsAt: string) => {
  const start = new Date(eventStartsAt);
  const weekBefore = new Date(start.getTime() - 7 * 86_400_000);
  const dayBefore = new Date(start.getTime() - 86_400_000);
  return toDateInput(weekBefore.getTime() > Date.now() ? weekBefore : dayBefore);
};

const fromPlan = (plan: StallPlan) => ({
  drafts: plan.types.length
    ? plan.types.map((type) => ({
        key: type.id,
        id: type.id,
        name: type.name,
        category: type.category,
        fee: type.feeKobo ? String(type.feeKobo / 100) : "0",
        quantity: String(type.quantity),
        includes: type.includes,
        locked: type.confirmed + type.inProgress > 0,
      }))
    : [{ ...newDraft("food"), name: "Food & drinks" }],
  payBy: plan.payBy ? toDateInput(new Date(plan.payBy)) : defaultPayBy(plan.eventStartsAt),
  acceptsRequests: plan.acceptsRequests,
});

/* The day the organiser picks, at the end of that day. */
const payByInstant = (day: string) => new Date(`${day}T23:59:00`);

const PlanForm = ({ eventId, plan }: { eventId: string; plan: StallPlan }) => {
  const router = useRouter();
  const save = useSaveStallPlan(eventId);
  const initial = fromPlan(plan);
  const [drafts, setDrafts] = useState<Draft[]>(initial.drafts);
  const [payBy, setPayBy] = useState(initial.payBy);
  const [acceptsRequests, setAcceptsRequests] = useState(initial.acceptsRequests);
  const [step, setStep] = useState<0 | 1>(0);
  const [tried, setTried] = useState(false);
  // Read once: the clock isn't render-safe, and a day's precision is all the pay-by check needs.
  const [now] = useState(() => Date.now());

  const update = (key: string, patch: Partial<Draft>) => setDrafts((current) => current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)));

  const feeKobo = (draft: Draft) => Number(draft.fee || 0) * 100;
  const problems = (draft: Draft) => {
    const out: Record<string, string> = {};
    if (draft.name.trim().length < 2) out.name = "Give this kind of stall a name.";
    const fee = feeKobo(draft);
    if (fee !== 0 && fee < 10_000) out.fee = "A fee is free, or ₦100 or more.";
    const quantity = Number(draft.quantity || 0);
    if (quantity < 1 || quantity > 500) out.quantity = "Offer 1 to 500 stalls.";
    return out;
  };
  const payByProblem = (() => {
    const when = payByInstant(payBy);
    if (Number.isNaN(when.getTime())) return "Pick the last day vendors can pay.";
    if (when.getTime() <= now) return "Pick a day after today.";
    if (when.getTime() >= new Date(plan.eventStartsAt).getTime()) return "Vendors need to pay before the event starts.";
    return "";
  })();
  const issues = [
    ...drafts.flatMap((draft, index) => Object.values(problems(draft)).map((message) => `Stall ${index + 1}: ${message}`)),
    ...(payByProblem ? [payByProblem] : []),
  ];

  const toReview = () => {
    setTried(true);
    if (issues.length === 0) {
      setStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const submit = async () => {
    try {
      await save.mutateAsync({
        acceptsRequests,
        payBy: payByInstant(payBy).toISOString(),
        types: drafts.map((draft) => ({
          id: draft.id,
          name: draft.name.trim(),
          category: draft.category,
          feeKobo: feeKobo(draft),
          quantity: Number(draft.quantity),
          includes: draft.includes.trim(),
        })),
      });
      toast.success("Stall plan saved");
      router.push(`/organizer/events/${eventId}/vendors`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't save the stall plan."));
    }
  };

  const potential = drafts.reduce((sum, draft) => sum + feeKobo(draft) * Number(draft.quantity || 0), 0);

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-4">
        <Link
          href={`/organizer/events/${eventId}/vendors`}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Vendors
        </Link>
        <h2 className="text-[clamp(28px,3.4vw,44px)] leading-none font-extrabold lowercase">
          plan your <span className="text-primary">stalls.</span>
        </h2>
        <Steps steps={["Your stalls", "Review"]} current={step} />
      </div>

      {step === 0 ? (
        <>
          {tried ? <IssueSummary messages={issues} /> : null}

          <div className="flex flex-col gap-4">
            {drafts.map((draft, index) => {
              const errors = tried ? problems(draft) : {};
              return (
                <Panel key={draft.key}>
                  <PanelHeader
                    title={draft.name.trim() || `Stall ${index + 1}`}
                    description={draft.locked ? "Vendors are already invited to or holding this stall, so its fee stays as it is." : undefined}
                    action={
                      drafts.length > 1 && !draft.locked ? (
                        <button
                          type="button"
                          onClick={() => setDrafts((current) => current.filter((item) => item.key !== draft.key))}
                          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-border px-3 text-[13px] font-semibold transition-colors hover:border-foreground"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      ) : undefined
                    }
                  />
                  <div className="grid gap-5 border-t-[1.5px] border-border px-5 py-5 sm:grid-cols-2 sm:px-6">
                    <label className="flex flex-col">
                      <SectionLabel>Name</SectionLabel>
                      <OrganizerField
                        value={draft.name}
                        onChange={(event) => update(draft.key, { name: event.target.value })}
                        placeholder="Food & drinks"
                        maxLength={60}
                        aria-invalid={Boolean(errors.name)}
                      />
                      <FieldError message={errors.name} />
                    </label>
                    <label className="flex flex-col">
                      <SectionLabel>What it&apos;s for</SectionLabel>
                      <select
                        className={SELECT_FIELD}
                        value={draft.category}
                        onChange={(event) => update(draft.key, { category: event.target.value as VendorCategory })}
                      >
                        {VENDOR_CATEGORIES.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col">
                      <SectionLabel hint="What you receive for each stall. 0 for free.">Stall fee</SectionLabel>
                      <AmountField
                        prefix="₦"
                        value={draft.fee}
                        onValueChange={(fee) => update(draft.key, { fee })}
                        placeholder="50,000"
                        disabled={draft.locked}
                        aria-invalid={Boolean(errors.fee)}
                      />
                      <FieldError message={errors.fee} />
                    </label>
                    <label className="flex flex-col">
                      <SectionLabel hint="How many of these stalls you have.">How many</SectionLabel>
                      <AmountField
                        value={draft.quantity}
                        onValueChange={(quantity) => update(draft.key, { quantity })}
                        placeholder="10"
                        aria-invalid={Boolean(errors.quantity)}
                      />
                      <FieldError message={errors.quantity} />
                    </label>
                    <label className="flex flex-col sm:col-span-2">
                      <SectionLabel hint="So vendors know what to bring.">What&apos;s included</SectionLabel>
                      <OrganizerField
                        value={draft.includes}
                        onChange={(event) => update(draft.key, { includes: event.target.value })}
                        placeholder="A 3m × 3m space, one table and a power point"
                        maxLength={300}
                      />
                    </label>
                  </div>
                </Panel>
              );
            })}
            {drafts.length < 12 ? (
              <button
                type="button"
                onClick={() => setDrafts((current) => [...current, newDraft("fashion")])}
                className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-[28px] border-[1.5px] border-dashed border-border text-[15px] font-semibold transition-colors hover:border-foreground"
              >
                <Plus className="h-4 w-4" />
                Add another kind of stall
              </button>
            ) : null}
          </div>

          <Panel>
            <PanelHeader title="Joining" description="When vendors must pay by, and whether they can ask you for a stall." />
            <div className="grid gap-5 border-t-[1.5px] border-border px-5 py-5 sm:grid-cols-2 sm:px-6">
              <label className="flex flex-col">
                <SectionLabel hint="Unpaid invitations close at the end of this day.">Last day to pay</SectionLabel>
                <OrganizerField type="date" value={payBy} onChange={(event) => setPayBy(event.target.value)} aria-invalid={Boolean(tried && payByProblem)} />
                <FieldError message={tried ? payByProblem : undefined} />
              </label>
              <div className="flex flex-col">
                <SectionLabel hint="Vendors browsing Vera can ask for a stall; you review each request.">Let vendors ask to join</SectionLabel>
                <div className="flex h-12 items-center gap-3">
                  <Switch checked={acceptsRequests} onChange={setAcceptsRequests} label="Let vendors ask to join" />
                  <span className="text-[15px]">{acceptsRequests ? "Yes, I'll review requests" : "No, invitation only"}</span>
                </div>
              </div>
            </div>
          </Panel>

          <div className="flex justify-end">
            <Button variant="ink" size="lg" onClick={toReview}>
              Review
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Check it over. Vendors pay the stall fee plus Vera&apos;s 5% + ₦100 on top; you receive the full stall fee, once the event is over.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {drafts.map((draft) => {
              const fee = feeKobo(draft);
              const vera = veraFee(fee);
              return (
                <Panel key={draft.key}>
                  <PanelHeader title={draft.name.trim()} description={`${categoryLabel(draft.category)} · ${Number(draft.quantity)} stalls`} />
                  <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
                    {fee > 0 ? (
                      <>
                        <MoneyLine label="Stall fee, to you" value={naira(fee)} />
                        <MoneyLine label="Vera's fee, paid by the vendor" value={naira(vera)} />
                        <MoneyLine label="The vendor pays" value={naira(fee + vera)} strong />
                      </>
                    ) : (
                      <MoneyLine label="Free stall" value="₦0" strong />
                    )}
                    {draft.includes.trim() ? <p className="pt-1 text-[13px] text-muted-foreground">Includes {draft.includes.trim()}</p> : null}
                  </div>
                </Panel>
              );
            })}
          </div>
          <Panel>
            <div className="flex flex-col gap-2.5 px-5 py-5 sm:px-6">
              <MoneyLine label="Last day to pay" value={longDate(payByInstant(payBy).toISOString())} />
              <MoneyLine label="Vendors can ask to join" value={acceptsRequests ? "Yes" : "No, invitation only"} />
              <MoneyLine label="If every stall is taken, you receive" value={naira(potential)} strong />
            </div>
          </Panel>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="line" size="lg" onClick={() => setStep(0)}>
              Back to edit
            </Button>
            <Button variant="ink" size="lg" onClick={submit} loading={save.isPending}>
              Save stall plan
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

const PlanStallsPage = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const planQuery = useStallPlan(eventId);
  if (planQuery.isError) {
    return <ErrorState message="Couldn't load the stall plan." onRetry={() => planQuery.refetch()} />;
  }
  if (!planQuery.data) {
    return <Skeleton className="h-96 w-full rounded-[28px]" />;
  }
  return <PlanForm eventId={eventId} plan={planQuery.data} />;
};

export default PlanStallsPage;
