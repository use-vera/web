"use client";

import { OrganizerTextarea } from "@/components/organizer/organizer-field";
import {
  DESK,
  ErrorState,
  Panel,
  PanelHeader,
  SectionLabel,
} from "@/components/organizer/organizer-primitives";
import {
  longDate,
  MoneyLine,
  naira,
  shortDate,
  StageBadge,
} from "@/components/organizer/vendors/vendor-ui";
import Button from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useMyStall, useVendorStallAction } from "@/lib/hooks/use-vendors";
import { VENDOR_STAGE_LABELS, type Stall } from "@/lib/types/vendors";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type Confirmable = "accept" | "decline" | "withdraw";

/* What each choice does, said before it's made. */
const explain = (action: Confirmable, stall: Stall) => {
  const event = stall.event.name;
  switch (action) {
    case "accept":
      return {
        title: `Take a stall at ${event}?`,
        body:
          stall.price.feeKobo > 0
            ? `Next you pay ${naira(stall.price.totalKobo)}, by ${shortDate(stall.payBy)}. The stall is yours once you've paid; until then it isn't held for you.`
            : "It's a free stall, so it's yours as soon as you accept.",
        confirm: "Accept invitation",
        reason: undefined,
      };
    case "decline":
      return {
        title: `Turn down ${event}?`,
        body: "The organiser is told, with your reason if you give one.",
        confirm: "Decline invitation",
        reason: "Reason (optional, the organiser sees it)",
      };
    case "withdraw": {
      const paid = stall.payment?.status === "paid";
      return {
        title:
          stall.status === "requested"
            ? "Take back your request?"
            : `Give up your stall at ${event}?`,
        body:
          stall.status === "requested"
            ? "The organiser is told. You can't ask again for this event."
            : paid
              ? `You're refunded ${naira(stall.payment?.amountKobo ?? 0)} minus Paystack's processing charge on your payment, which Paystack keeps. The stall goes back to the organiser.`
              : "The stall goes back to the organiser. You haven't paid anything, so there's nothing to refund.",
        confirm:
          stall.status === "requested" ? "Take back request" : "Give up stall",
        reason: "Reason (optional, the organiser sees it)",
      };
    }
  }
};

const ConfirmAction = ({
  stall,
  action,
  onClose,
}: {
  stall: Stall;
  action: Confirmable;
  onClose: () => void;
}) => {
  const act = useVendorStallAction(stall.id);
  const [reason, setReason] = useState("");
  const info = explain(action, stall);
  const confirm = async () => {
    try {
      const next = await act.mutateAsync({
        action,
        reason: reason.trim() || undefined,
      });
      toast.success(
        action === "accept"
          ? next.status === "confirmed"
            ? "Accepted. The stall is yours."
            : "Accepted. Pay to make the stall yours."
          : action === "decline"
            ? "Invitation declined"
            : stall.status === "requested"
              ? "Request taken back"
              : "Stall given up",
      );
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't do that just now."));
    }
  };
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent
        showClose={false}
        className="max-w-md rounded-[28px] border-[1.5px] border-border bg-background"
      >
        <div className="flex flex-col gap-4 p-6">
          <DialogTitle className="text-[22px] leading-tight font-extrabold">
            {info.title}
          </DialogTitle>
          <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
            {info.body}
          </p>
          {info.reason ? (
            <label className="flex flex-col">
              <SectionLabel>{info.reason}</SectionLabel>
              <OrganizerTextarea
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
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
              variant={action === "accept" ? "ink" : undefined}
              className={
                action === "accept"
                  ? undefined
                  : "bg-destructive text-white hover:opacity-90"
              }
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

/* Paying: Paystack opens in a popup, and once it closes Vera checks the payment. */
const usePayment = (stall: Stall | undefined) => {
  const act = useVendorStallAction(stall?.id ?? "");
  const [checking, setChecking] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );

  const verify = async (quiet = false) => {
    setChecking(true);
    try {
      const next = await act.mutateAsync({ action: "verify" });
      if (next.status === "confirmed") {
        toast.success("Paid. The stall is yours.");
      } else if (!quiet) {
        toast.message(
          "We haven't seen the payment yet. If you paid, give it a minute and check again.",
        );
      }
    } catch (error) {
      if (!quiet)
        toast.error(getApiErrorMessage(error, "Couldn't check the payment."));
    } finally {
      setChecking(false);
    }
  };

  const openPaystack = (url: string) => {
    const popup = window.open(
      url,
      "vera-stall-payment",
      "width=480,height=720",
    );
    if (!popup) {
      // Paystack returns to a page that closes itself, so it has to be a separate window.
      toast.error(
        "Your browser blocked the Paystack window. Allow pop-ups for Vera, then press Continue paying.",
      );
      return;
    }
    if (timer.current) window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      if (!popup.closed) return;
      if (timer.current) window.clearInterval(timer.current);
      timer.current = null;
      void verify();
    }, 800);
  };

  const pay = async () => {
    try {
      const next = await act.mutateAsync({ action: "pay" });
      if (next.payment?.authorizationUrl) {
        openPaystack(next.payment.authorizationUrl);
      } else if (next.status === "confirmed") {
        toast.success("The stall is yours.");
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't start the payment."));
    }
  };

  return { pay, verify, openPaystack, busy: act.isPending || checking };
};

const timeline = (stall: Stall) => {
  const rows: { when: string; text: string }[] = [
    {
      when: stall.createdAt,
      text:
        stall.origin === "invite"
          ? "The organiser invited you"
          : "You asked for a stall",
    },
  ];
  if (stall.respondedAt && stall.status !== "declined") {
    rows.push({
      when: stall.respondedAt,
      text:
        stall.origin === "invite"
          ? "You accepted"
          : "The organiser approved your request",
    });
  }
  if (stall.payment?.paidAt)
    rows.push({
      when: stall.payment.paidAt,
      text: `You paid ${naira(stall.payment.amountKobo)}`,
    });
  if (stall.closedAt) {
    const closed: Record<string, string> = {
      declined:
        stall.origin === "invite"
          ? "You declined"
          : "The organiser declined your request",
      expired: "It closed: the pay-by date passed",
      withdrawn:
        stall.origin === "request" && !stall.respondedAt
          ? "You took back your request"
          : "You gave up the stall",
      removed: "The organiser removed your stall",
      cancelled:
        stall.origin === "invite"
          ? "The organiser withdrew the invitation"
          : "It was cancelled",
    };
    rows.push({
      when: stall.closedAt,
      text: closed[stall.status] ?? "It closed",
    });
  }
  return rows;
};

/* The one thing the vendor should know about where it stands. */
const headline = (stall: Stall) => {
  const payment = stall.payment;
  if (payment?.status === "refund_due")
    return {
      tone: "yellow" as const,
      text: `Refunding ${naira(payment.refundKobo)} to you. It can take a few working days to reach your bank.`,
    };
  if (payment?.status === "refunded")
    return {
      tone: "cream" as const,
      text: `Refunded ${naira(payment.refundKobo)} to you.`,
    };
  switch (stall.status) {
    case "invited":
      return {
        tone: "blue" as const,
        text:
          stall.price.feeKobo > 0
            ? `You're invited. Accept and pay ${naira(stall.price.totalKobo)} by ${shortDate(stall.payBy)} to take the stall.`
            : `You're invited to a free stall. Accept by ${shortDate(stall.payBy)} to take it.`,
      };
    case "requested":
      return {
        tone: "yellow" as const,
        text: "You've asked for a stall. The organiser will approve or decline, and you'll be told either way.",
      };
    case "awaiting_payment":
      return payment?.status === "pending"
        ? {
            tone: "pink" as const,
            text: "Your payment is in progress. Finish it in the Paystack window, or check on it below.",
          }
        : {
            tone: "pink" as const,
            text: `Pay ${naira(stall.price.totalKobo)} by ${shortDate(stall.payBy)}. The stall is yours once you've paid.`,
          };
    case "confirmed":
      return {
        tone: "green" as const,
        text: `The stall is yours. See you at ${stall.event.name}.`,
      };
    default:
      return {
        tone: "cream" as const,
        text: stall.closedReason
          ? `Closed. Reason given: ${stall.closedReason}`
          : "This stall is closed.",
      };
  }
};

const VendorStallPage = () => {
  const { stallId } = useParams<{ stallId: string }>();
  const stallQuery = useMyStall(stallId);
  const stall = stallQuery.data;
  const payment = usePayment(stall);
  const [confirming, setConfirming] = useState<Confirmable | null>(null);

  if (stallQuery.isError) {
    return (
      <div className={DESK}>
        <ErrorState
          message="Couldn't load this stall."
          onRetry={() => stallQuery.refetch()}
        />
      </div>
    );
  }
  if (!stall) {
    return (
      <div className={DESK}>
        <Skeleton className="mt-8 h-96 w-full rounded-[28px]" />
      </div>
    );
  }

  const top = headline(stall);
  const image = cloudinaryVariant(stall.event.imageUrl, "card");
  const can = (action: string) => stall.youCan.includes(action as never);
  const pending =
    stall.payment?.status === "pending" && stall.status === "awaiting_payment";

  return (
    <div className={DESK}>
      <div className="flex flex-col gap-6 pt-[clamp(16px,2.4vw,32px)] pb-12">
        <Link
          href="/vendor/stalls"
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-semibold transition-colors hover:border-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Stalls
        </Link>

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
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[clamp(26px,3.2vw,40px)] leading-none font-extrabold">
                {stall.event.name}
              </h1>
              <StageBadge status={stall.status} labels={VENDOR_STAGE_LABELS} />
            </div>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              {longDate(stall.event.startsAt)} · {stall.stallType.name}
            </p>
          </div>
        </header>

        <div
          className="rounded-[24px] p-5"
          style={{
            backgroundColor: POSTER_TONES[top.tone].bg,
            color: POSTER_TONES[top.tone].fg,
          }}
        >
          <p className="text-[15px] leading-relaxed font-semibold">
            {top.text}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
          <div className="flex flex-col gap-6">
            {stall.note ? (
              <Panel>
                <PanelHeader
                  title={
                    stall.origin === "invite"
                      ? "From the organiser"
                      : "Your pitch"
                  }
                />
                <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] leading-relaxed whitespace-pre-line sm:px-6">
                  {stall.note}
                </p>
              </Panel>
            ) : null}
            {stall.stallType.includes ? (
              <Panel>
                <PanelHeader title="What the stall includes" />
                <p className="border-t-[1.5px] border-border px-5 py-5 text-[15px] leading-relaxed sm:px-6">
                  {stall.stallType.includes}
                </p>
              </Panel>
            ) : null}
            <Panel>
              <PanelHeader title="What's happened" />
              <ol className="border-t-[1.5px] border-border">
                {timeline(stall).map((row) => (
                  <li
                    key={`${row.when}-${row.text}`}
                    className="flex flex-col gap-0.5 border-b-[1.5px] border-border px-5 py-4 last:border-b-0 sm:flex-row sm:justify-between sm:px-6"
                  >
                    <span className="text-[15px] font-semibold">
                      {row.text}
                    </span>
                    <span className="text-[13px] text-muted-foreground">
                      {longDate(row.when)}
                    </span>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>

          <div className="flex flex-col gap-4">
            <Panel>
              <PanelHeader title="What you pay" />
              <div className="flex flex-col gap-2.5 border-t-[1.5px] border-border px-5 py-5 sm:px-6">
                {stall.price.feeKobo > 0 ? (
                  <>
                    <MoneyLine
                      label="Stall fee, to the organiser"
                      value={naira(stall.price.feeKobo)}
                    />
                    <MoneyLine
                      label="Vera's fee (5% + ₦100)"
                      value={naira(stall.price.veraFeeKobo)}
                    />
                    <MoneyLine
                      label="You pay"
                      value={naira(stall.price.totalKobo)}
                      strong
                    />
                  </>
                ) : (
                  <MoneyLine label="A free stall" value="₦0" strong />
                )}
              </div>
            </Panel>

            {stall.youCan.length || pending ? (
              <Panel>
                <PanelHeader title="Next step" />
                <div className="flex flex-col gap-2 border-t-[1.5px] border-border p-5 sm:p-6">
                  {can("accept") ? (
                    <Button
                      variant="ink"
                      onClick={() => setConfirming("accept")}
                    >
                      Accept invitation
                    </Button>
                  ) : null}
                  {pending && stall.payment?.authorizationUrl ? (
                    <>
                      <Button
                        variant="ink"
                        onClick={() =>
                          payment.openPaystack(
                            stall.payment?.authorizationUrl ?? "",
                          )
                        }
                        disabled={payment.busy}
                      >
                        Continue paying
                      </Button>
                      <Button
                        variant="line"
                        onClick={() => payment.verify()}
                        loading={payment.busy}
                      >
                        I&apos;ve paid, check now
                      </Button>
                    </>
                  ) : can("pay") ? (
                    <Button
                      variant="ink"
                      onClick={payment.pay}
                      loading={payment.busy}
                    >
                      Pay {naira(stall.price.totalKobo)}
                    </Button>
                  ) : null}
                  {can("decline") ? (
                    <Button
                      variant="line"
                      onClick={() => setConfirming("decline")}
                    >
                      Decline
                    </Button>
                  ) : null}
                  {can("withdraw") ? (
                    <Button
                      variant="line"
                      onClick={() => setConfirming("withdraw")}
                    >
                      {stall.status === "requested"
                        ? "Take back request"
                        : "Give up stall"}
                    </Button>
                  ) : null}
                  {payment.busy ? (
                    <p className="flex items-center gap-1.5 pt-1 text-[13px] text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Working on it…
                    </p>
                  ) : null}
                </div>
              </Panel>
            ) : null}
          </div>
        </div>
      </div>
      {confirming ? (
        <ConfirmAction
          stall={stall}
          action={confirming}
          onClose={() => setConfirming(null)}
        />
      ) : null}
    </div>
  );
};

export default VendorStallPage;
