"use client";

import { type PayLine } from "@/lib/pricing";
import { PayDialog } from "@/components/payments/pay-dialog";
import Button from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { onCheckoutDone } from "@/lib/checkout-channel";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { PAYMENT_OPTIONS_KEY } from "@/lib/hooks/use-payment-options";
import { PAYMENT_CODES, type PayWith } from "@/lib/types/payments";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";

/** What the dialog is asking. Each question is answered once. */
export interface PayQuestion {
  amountKobo: number;
  /** What the amount is made of. */
  lines: PayLine[];
  /** Why it's being asked again: declined, or the total changed. */
  notice: string;
}

interface PayRequest<T> {
  amountKobo: number;
  /** What it's made of, for the buyer to check (see lib/pricing.ts). */
  lines: PayLine[];
  /** Starts the payment. Without a choice, there was nothing to pay. */
  start: (payWith?: PayWith) => Promise<T>;
  /** Paystack's page for what was started, when it needs one. */
  payUrl: (started: T) => string | null | undefined;
  /** Paystack's window is open and the buyer is in it. */
  onWindowOpen?: () => void;
  /** They said they didn't pay, so what was being held can go. */
  onGiveUp?: (started: T) => void;
}

const WINDOW_NAME = "vera-checkout";
const WINDOW_SHAPE = "width=480,height=720";

/* Browsers only allow a new window straight from a click, and Paystack's
   address arrives later, so the window opens first and is sent there after. */
const openWaitingWindow = () => {
  const popup = window.open("", WINDOW_NAME, WINDOW_SHAPE);
  try {
    if (popup) {
      popup.document.title = "Paystack";
      popup.document.body.textContent = "Opening Paystack…";
      popup.document.body.style.cssText = "font: 600 15px system-ui; padding: 32px";
    }
  } catch {
    /* A window left over from before, on Paystack's site: still usable. */
  }
  return popup;
};

/**
 * Paying for anything on the web.
 *
 *   const { pay, payDialogs } = usePay();
 *   const order = await pay({ amountKobo, lines, start: (payWith) => …, payUrl: (o) => o.payment?.authorizationUrl });
 *   if (!order) return; // they changed their mind
 *
 * Asks how to pay, starts the payment, and waits for them to finish in
 * Paystack's window when there is one. A declined card or a changed total asks again,
 * saying why. It never says whether the money arrived: anything still pending
 * has to be verified with v2. Render `payDialogs` once on the page.
 */
export const usePay = () => {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState<PayQuestion | null>(null);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);
  /* Paystack's window looks closed, and nothing has said it's done. */
  const [unsure, setUnsure] = useState(false);
  const answer = useRef<((choice: PayWith | null) => void) | null>(null);
  const opened = useRef<((popup: Window | null) => void) | null>(null);
  const finished = useRef<((paid: boolean) => void) | null>(null);
  const waitingWindow = useRef<Window | null>(null);

  const settle = useCallback((choice: PayWith | null) => {
    /* A saved card is charged without Paystack's page, so it opens none. */
    if (choice && "method" in choice) {
      waitingWindow.current = openWaitingWindow();
    }
    setQuestion(null);
    answer.current?.(choice);
    answer.current = null;
  }, []);

  const settleBlocked = useCallback((popup: Window | null) => {
    setBlockedUrl(null);
    opened.current?.(popup);
    opened.current = null;
  }, []);

  /* A page that goes away mid-question shouldn't leave its caller waiting. */
  useEffect(
    () => () => {
      answer.current?.(null);
      opened.current?.(null);
      finished.current?.(false);
    },
    [],
  );

  const ask = useCallback(
    (next: PayQuestion) =>
      new Promise<PayWith | null>((resolve) => {
        answer.current?.(null);
        answer.current = resolve;
        setQuestion(next);
      }),
    [],
  );

  const closeWaitingWindow = useCallback(() => {
    waitingWindow.current?.close();
    waitingWindow.current = null;
  }, []);

  /**
   * Shows Paystack's page and waits for the buyer to finish with it. False
   * when they say they didn't pay.
   *
   * Paystack's last page tells this one it's done. Otherwise the window looks
   * closed, which isn't proof: a bot check or a bank's page can cut the link
   * between the two windows while the buyer is still paying. So they're asked.
   */
  const openPaystack = useCallback(async (url: string, onWindowOpen?: () => void) => {
    let popup = waitingWindow.current;
    waitingWindow.current = null;
    if (popup && !popup.closed) {
      popup.location.href = url;
    } else {
      popup = window.open(url, WINDOW_NAME, WINDOW_SHAPE);
    }
    if (!popup) {
      popup = await new Promise<Window | null>((resolve) => {
        opened.current = resolve;
        setBlockedUrl(url);
      });
    }
    if (!popup) {
      return false;
    }
    onWindowOpen?.();
    const paystack = popup;
    return new Promise<boolean>((resolve) => {
      const finish = (paid: boolean) => {
        window.clearInterval(timer);
        stopListening();
        finished.current = null;
        setUnsure(false);
        resolve(paid);
      };
      const stopListening = onCheckoutDone(() => finish(true));
      finished.current = finish;
      const timer = window.setInterval(() => {
        if (paystack.closed) {
          window.clearInterval(timer);
          setUnsure(true);
        }
      }, 700);
    });
  }, []);

  const pay = useCallback(
    async <T,>({ amountKobo, lines, start, payUrl, onWindowOpen, onGiveUp }: PayRequest<T>): Promise<T | null> => {
      let next: PayQuestion = { amountKobo, lines, notice: "" };
      for (;;) {
        const choice = next.amountKobo > 0 ? await ask(next) : undefined;
        if (choice === null) {
          return null;
        }
        try {
          const started = await start(choice);
          const url = payUrl(started);
          if (url && !(await openPaystack(url, onWindowOpen))) {
            onGiveUp?.(started);
            return null;
          }
          closeWaitingWindow();
          /* A card being saved is there for next time once it's paid. */
          void queryClient.invalidateQueries({ queryKey: PAYMENT_OPTIONS_KEY });
          return started;
        } catch (error) {
          closeWaitingWindow();
          const refused = axios.isAxiosError<{ code?: string; details?: { amountKobo?: unknown } | null }>(error)
            ? error.response?.data
            : undefined;
          if (!PAYMENT_CODES.includes(refused?.code ?? "")) {
            throw error;
          }
          void queryClient.invalidateQueries({ queryKey: PAYMENT_OPTIONS_KEY });
          const total = refused?.details?.amountKobo;
          next = {
            lines,
            amountKobo: typeof total === "number" ? total : next.amountKobo,
            notice: getApiErrorMessage(error, "That didn't go through. Try another way to pay."),
          };
        }
      }
    },
    [ask, closeWaitingWindow, openPaystack, queryClient],
  );

  const payDialogs = (
    <>
      {question ? (
        <PayDialog
          /* A fresh start for each question: what was picked last time may be what failed. */
          key={`${question.amountKobo}-${question.notice}`}
          question={question}
          onAnswer={settle}
        />
      ) : null}
      <Dialog open={Boolean(blockedUrl)} onOpenChange={(open) => (open ? undefined : settleBlocked(null))}>
        <DialogContent
          showClose={false}
          className="max-w-md rounded-[28px] border-[1.5px] border-border bg-background"
        >
          <div className="flex flex-col gap-4 p-6">
            <DialogTitle className="text-[22px] leading-tight font-extrabold">One more step</DialogTitle>
            <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
              Your payment finishes on Paystack, in a new window.
            </p>
            <div className="mt-2 flex justify-end gap-2.5">
              <Button size="sm" variant="line" onClick={() => settleBlocked(null)}>
                Not now
              </Button>
              <Button
                size="sm"
                variant="ink"
                onClick={() => settleBlocked(window.open(blockedUrl ?? "", WINDOW_NAME, WINDOW_SHAPE))}
              >
                Open Paystack
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={unsure}>
        <DialogContent
          showClose={false}
          className="max-w-md rounded-[28px] border-[1.5px] border-border bg-background"
        >
          <div className="flex flex-col gap-4 p-6">
            <DialogTitle className="text-[22px] leading-tight font-extrabold">Finished paying?</DialogTitle>
            <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
              If the Paystack window is still open, finish there first. This page carries on by itself once you&apos;re
              done.
            </p>
            <div className="mt-2 flex justify-end gap-2.5">
              <Button size="sm" variant="line" onClick={() => finished.current?.(false)}>
                I didn&apos;t pay
              </Button>
              <Button size="sm" variant="ink" onClick={() => finished.current?.(true)}>
                I&apos;ve paid
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

  return { pay, openPaystack, payDialogs };
};
