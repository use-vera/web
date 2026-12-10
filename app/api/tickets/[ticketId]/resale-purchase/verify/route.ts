import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { badRequest, forwardBackendError, ok } from "@/lib/api/route-helpers";
import type { OrderV2 } from "@/lib/api/v2/types";
import { NextRequest, NextResponse } from "next/server";

/** Confirms a resale payment. paymentAttemptId is the order from initialize. */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { paymentAttemptId?: string };
  if (!body.paymentAttemptId) {
    return badRequest("Missing the payment to check.");
  }

  try {
    const { order } = await backendData<{ order: OrderV2 }>(
      "post",
      `/orders/${encodeURIComponent(body.paymentAttemptId)}/verify`,
    );
    if (order.status !== "paid") {
      return NextResponse.json(
        { success: false, message: "The payment hasn't been confirmed yet.", code: "PAYMENT_PENDING", details: null },
        { status: 409 },
      );
    }
    return ok({ ticket: { _id: order.ticketIds[0] ?? order.id } });
  } catch (error) {
    return forwardBackendError(error);
  }
}
