import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toVerified } from "@/lib/api/v2/checkout";
import type { OrderV2 } from "@/lib/api/v2/types";
import { NextResponse } from "next/server";

/**
 * Checks a payment with Paystack through v2. The id is the order's (see
 * toPurchase). Until the order is paid this answers 409, which the web's
 * checkout treats as "not yet" and asks again.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/tickets/[ticketId]/verify">) {
  const { ticketId: orderId } = await ctx.params;

  try {
    const { order } = await backendData<{ order: OrderV2 }>("post", `/orders/${encodeURIComponent(orderId)}/verify`);
    if (order.status !== "paid") {
      return NextResponse.json(
        {
          success: false,
          message: "The payment hasn't been confirmed yet.",
          code: "PAYMENT_PENDING",
          details: { status: order.status },
        },
        { status: 409 },
      );
    }
    return ok(toVerified(order), "Payment confirmed");
  } catch (error) {
    return forwardBackendError(error);
  }
}
