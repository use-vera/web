import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import type { OrderV2 } from "@/lib/api/v2/types";
import type { CheckoutSessionResponse } from "@/lib/types/money";
import { NextRequest } from "next/server";

/** Buys a resale ticket. From the marketplace, so ticketId is the listing's id. */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: listingId } = await params;

  try {
    const { order } = await backendData<{ order: OrderV2 }>(
      "post",
      `/resale/${encodeURIComponent(listingId)}/checkout`,
      { body: { returnUrl: process.env.CHECKOUT_RETURN_URL || undefined } },
    );
    const session: CheckoutSessionResponse = {
      requiresPayment: Boolean(order.payment?.authorizationUrl),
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
