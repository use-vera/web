import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import type { OrderV2 } from "@/lib/api/v2/types";
import type { CheckoutSessionResponse } from "@/lib/types/money";
import { NextRequest } from "next/server";

/** Buys a resale ticket. From the marketplace, so ticketId is the listing's id. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: listingId } = await params;
  const payWith = payWithFrom(await readBody(request));

  try {
    const { order } = await backendData<{ order: OrderV2 }>(
      "post",
      `/resale/${encodeURIComponent(listingId)}/checkout`,
      { body: { returnUrl: process.env.CHECKOUT_RETURN_URL || undefined, payWith } },
    );
    const session: CheckoutSessionResponse = {
      requiresPayment: order.status === "pending",
      payment: order.payment?.authorizationUrl
        ? {
            reference: order.payment.reference,
            authorizationUrl: order.payment.authorizationUrl,
            accessCode: order.payment.accessCode ?? undefined,
          }
        : null,
      /* The order: verify takes it back. */
      paymentAttemptId: order.id,
      kind: "ticket_resale_purchase",
    };
    return ok(session);
  } catch (error) {
    return forwardBackendError(error);
  }
}
