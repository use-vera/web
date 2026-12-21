import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toPurchase } from "@/lib/api/v2/checkout";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import type { OrderV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ ticketId: string }> };

/** Starts paying the difference for a better tier. The response's ticket id is the order to verify. */
export async function POST(request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  const body = (await readBody(request)) as { ticketCategoryId?: string };

  try {
    const { order } = await backendData<{ order: OrderV2 }>(
      "post",
      `/tickets/${encodeURIComponent(ticketId)}/upgrade`,
      {
        body: {
          tierId: body.ticketCategoryId,
          returnUrl: process.env.CHECKOUT_RETURN_URL || undefined,
          payWith: payWithFrom(body),
        },
      },
    );
    return ok(toPurchase(order, 5, "absorbed"));
  } catch (error) {
    return forwardBackendError(error);
  }
}
