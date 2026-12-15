"use client";

import { OrganizerTextarea } from "@/components/organizer/organizer-field";
import { ErrorState, Panel, PanelHeader, SectionLabel, SELECT_FIELD } from "@/components/organizer/organizer-primitives";
import { longDate, MoneyLine, naira, shortDate, StageBadge, VendorLogo } from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useStall, useStallAction, useStallPlan } from "@/lib/hooks/use-vendors";
import { categoryLabel, type Stall } from "@/lib/types/vendors";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

type OrganizerAction = "approve" | "decline" | "cancel" | "remove";

/* What each action does, said plainly before it's done. */
const consequence = (action: OrganizerAction, stall: Stall): { title: string; body: ReactNode; confirm: string; reason?: string } => {
  const name = stall.vendor.name;
  switch (action) {
    case "approve":
      return {
        title: `Give ${name} a stall?`,
        body:
          stall.price.feeKobo > 0
            ? `They'll be asked to pay by ${shortDate(stall.payBy)}. The stall is theirs once they've paid.`
            : "It's a free stall, so it's theirs as soon as you approve.",
        confirm: "Approve request",
      };
    case "decline":
      return {
        title: `Decline ${name}'s request?`,
        body: "They'll be told, with your reason if you give one. They can't ask again for this event.",
        confirm: "Decline request",
        reason: "Reason (optional, they'll see it)",
      };
    case "cancel":
      return {
        title: `Withdraw the invitation to ${name}?`,
        body: "They'll be told, and they won't be able to accept or pay. You can invite them again later.",
        confirm: "Withdraw invitation",
        reason: "Reason (optional, they'll see it)",
      };
    case "remove":
      return {
        title: `Remove ${name}'s stall?`,
        body: (
          <>
            {stall.payment?.status === "paid" ? (
              <>
                They get everything they paid back ({naira(stall.payment.amountKobo)}). Paystack keeps its processing charge on the original
                payment, and that comes out of your balance. The stall goes back on offer.
              </>
            ) : (
              "Their stall goes back on offer, and they'll be told."
            )}
          </>
        ),
        confirm: "Remove stall",
        reason: "Reason (optional, they'll see it)",
      };
  }
};

const ActionDialog = ({ stall, action, onClose, eventId }: { stall: Stall; action: OrganizerAction; onClose: () => void; eventId: string }) => {
  const act = useStallAction(stall.id);
  const planQuery = useStallPlan(eventId);
  const [reason, setReason] = useState("");
  const [stallTypeId, setStallTypeId] = useState(stall.stallType.id);
  const info = consequence(action, stall);
  const destructive = action !== "approve";

  const confirm = async () => {
    try {
      await act.mutateAsync({ action, input: { reason: reason.trim() || undefined, stallTypeId: action === "approve" ? stallTypeId : undefined } });
      toast.success(
        { approve: "Request approved", decline: "Request declined", cancel: "Invitation withdrawn", remove: "Stall removed" }[action],
      );
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't do that just now."));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent showClose={false} className="max-w-md rounded-[28px] border-[1.5px] border-border bg-background">
        <div className="flex flex-col gap-4 p-6">
          <DialogTitle className="text-[22px] leading-tight font-extrabold">{info.title}</DialogTitle>
          <div className="text-[15px] leading-relaxed text-pretty text-muted-foreground">{info.body}</div>
          {action === "approve" && planQuery.data ? (
            <label className="flex flex-col">
              <SectionLabel hint="They asked for this stall; you can offer a different one.">Stall</SectionLabel>
              <select className={SELECT_FIELD} value={stallTypeId} onChange={(event) => setStallTypeId(event.target.value)}>
                {planQuery.data.types.map((type) => (
                  <option key={type.id} value={type.id} disabled={type.left <= 0 && type.id !== stall.stallType.id}>
                    {type.name} · {type.feeKobo > 0 ? naira(type.vendorPaysKobo) : "Free"}
                    {type.left <= 0 ? " · all taken" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {info.reason ? (
            <label className="flex flex-col">
              <SectionLabel>{info.reason}</SectionLabel>
              <OrganizerTextarea rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
          ) : null}
          <div className="mt-2 flex justify-end gap-2.5">
            <DialogClose
              render={
                <Button size="sm" variant="line" disabled={act.isPending}>
                  Not now
                </Button>
              }
            />
            <Button
              size="sm"
              variant={destructive ? undefined : "ink"}
              className={destructive ? "bg-destructive text-white hover:opacity-90" : undefined}
              loading={act.isPending}
              onClick={confirm}
            >
              {info.confirm}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* The stall's history, oldest first. */
const timeline = (stall: Stall) => {
  const rows: { when: string; text: string }[] = [
    { when: stall.createdAt, text: stall.origin === "invite" ? "You invited them" : "They asked for a stall" },
  ];
  if (stall.respondedAt && stall.status !== "declined") {
    rows.push({ when: stall.respondedAt, text: stall.origin === "invite" ? "They accepted" : "You approved their request" });
  }
  if (stall.payment?.paidAt) rows.push({ when: stall.payment.paidAt, text: `They paid ${naira(stall.payment.amountKobo)}` });
  if (stall.confirmedAt && !stall.payment?.paidAt) rows.push({ when: stall.confirmedAt, text: "Their stall was confirmed" });
  if (stall.closedAt) {
    const closed: Record<string, string> = {
      declined: stall.origin === "invite" ? "They declined" : "You declined their request",
      expired: "It closed: nobody acted by the pay-by date",
      withdrawn: "They withdrew",
      removed: "You removed their stall",
      cancelled: stall.origin === "invite" ? "The invitation was withdrawn" : "It was cancelled",
    };
    rows.push({ when: stall.closedAt, text: closed[stall.status] ?? "It closed" });
  }
  return rows;
};

const paymentLine = (stall: Stall) => {
  const payment = stall.payment;
  if (!payment) {
    if (stall.status === "awaiting_payment") return `Waiting for them to pay, by ${shortDate(stall.payBy)}`;
    if (stall.status === "confirmed") return "A free stall";
    return null;
  }
  switch (payment.status) {
    case "pending":
      return "They're paying right now";
    case "paid":
      return `Paid ${payment.paidAt ? shortDate(payment.paidAt) : ""}. Yours once the event is over.`;
    case "refund_due":
      return `Refunding ${naira(payment.refundKobo)} to them`;
    case "refunded":
      return `Refunded ${naira(payment.refundKobo)} to them`;
    default:
      return stall.status === "awaiting_payment" ? `Waiting for them to pay, by ${shortDate(stall.payBy)}` : null;
  }
};

const ACTION_LABELS: Record<OrganizerAction, string> = {
  approve: "Approve request",
  decline: "Decline request",
  cancel: "Withdraw invitation",
  remove: "Remove stall",
};

const StallPage = () => {
  const { eventId, stallId } = useParams<{ eventId: string; stallId: string }>();
  const stallQuery = useStall(stallId);
  const [action, setAction] = useState<OrganizerAction | null>(null);
  const stall = stallQuery.data;

  if (stallQuery.isError) {
    return <ErrorState message="Couldn't load this stall." onRetry={() => stallQuery.refetch()} />;
  }
  if (!stall) {
    return <Skeleton className="h-96 w-full rounded-[28px]" />;
  }

  const actions = stall.youCan.filter((item): item is OrganizerAction => item in ACTION_LABELS);
  const payment = paymentLine(stall);

  return (
    <div className="flex flex-col gap-6 pb-12">
      <Link
        href={`/organizer/events/${eventId}/vendors`}
        className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Vendors
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <VendorLogo vendor={stall.vendor} className="h-16 w-16 rounded-[20px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[clamp(26px,3.2vw,40px)] leading-none font-extrabold">{stall.vendor.name}</h2>
            <StageBadge status={stall.status} />
          </div>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {stall.stallType.name}
            {stall.stallType.category ? ` · ${categoryLabel(stall.stallType.category)}` : ""}
            {stall.vendor.city ? ` · ${stall.vendor.city}` : ""}
          </p>
        </div>
        <Link
          href={`/organizer/vendors/${stall.vendor.id}?event=${eventId}`}
          className="inline-flex h-10 w-fit items-center gap-1 rounded-full border-[1.5px] border-border px-4 text-sm font-semibold transition-colors hover:border-foreground"
        >
          Their profile
          <ChevronRight className="h-4 w-4" />
        </Link>
      </header>

      {stall.status === "requested" ? (
        <div className="rounded-[24px] p-5" style={{ backgroundColor: POSTER_TONES.yellow.bg, color: POSTER_TONES.yellow.fg }}>
          <p className="text-[15px] font-bold">{stall.vendor.name} would like a stall</p>
          <p className="mt-1 text-[13px] leading-relaxed font-medium opacity-80">
            Look over their pitch and their profile, then approve or decline. Approve before {shortDate(stall.payBy)}, the last day to pay.
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="flex flex-col gap-6">
          {stall.note ? (
            <Panel>
              <PanelHeader title={stall.origin === "invite" ? "Your note to them" : "Their pitch"} />
              <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] leading-relaxed whitespace-pre-line sm:px-6">{stall.note}</p>
            </Panel>
          ) : null}
          <Panel>
            <PanelHeader title="What's happened" />
            <ol className="border-t-[1.5px] border-border">
              {timeline(stall).map((row) => (
                <li key={`${row.when}-${row.text}`} className="flex flex-col gap-0.5 border-b-[1.5px] border-border px-5 py-4 last:border-b-0 sm:flex-row sm:justify-between sm:px-6">
                  <span className="text-[15px] font-semibold">{row.text}</span>
                  <span className="text-[13px] text-muted-foreground">{longDate(row.when)}</span>
                </li>
              ))}
            </ol>
            {stall.closedReason ? (
              <p className="border-t-[1.5px] border-border px-5 py-4 text-[13px] text-muted-foreground sm:px-6">Reason given: {stall.closedReason}</p>
            ) : null}
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel>
            <PanelHeader title="The money" description={payment ?? undefined} />
            <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
              {stall.price.feeKobo > 0 ? (
                <>
                  <MoneyLine label="Stall fee, to you" value={naira(stall.price.feeKobo)} />
                  <MoneyLine label="Vera's fee, paid by them" value={naira(stall.price.veraFeeKobo)} />
                  <MoneyLine label="They pay" value={naira(stall.price.totalKobo)} strong />
                </>
              ) : (
                <MoneyLine label="A free stall" value="₦0" strong />
              )}
            </div>
          </Panel>
          {actions.length ? (
            <Panel>
              <PanelHeader title="Next step" />
              <div className="flex flex-col gap-2 border-t-[1.5px] border-border p-5 sm:p-6">
                {actions.map((item) => (
                  <Button key={item} variant={item === "approve" ? "ink" : "line"} onClick={() => setAction(item)}>
                    {ACTION_LABELS[item]}
                  </Button>
                ))}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>

      {action ? <ActionDialog stall={stall} action={action} eventId={eventId} onClose={() => setAction(null)} /> : null}
    </div>
  );
};

export default StallPage;
