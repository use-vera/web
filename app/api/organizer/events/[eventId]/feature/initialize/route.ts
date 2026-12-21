import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toFeatureCheckout, type FeaturedBookingV2 } from "@/lib/api/v2/featured";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import { NextRequest } from "next/server";

/** Books featured days and starts paying for them. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { startDate?: string; days?: number };
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/featured`, {
    body: {
      firstDay: body.startDate,
      days: body.days,
      returnUrl: process.env.CHECKOUT_RETURN_URL || undefined,
      payWith: payWithFrom(body),
    },
    adapt: ({ booking }: { booking: FeaturedBookingV2 }) => toFeatureCheckout(booking),
  });
}
