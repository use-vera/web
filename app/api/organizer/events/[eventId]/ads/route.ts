import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import { NextRequest } from "next/server";

/** Books places and starts paying. v2 prices it: no amount is sent from here. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as Record<string, unknown>;
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/ads`, {
    body: {
      formats: body.formats,
      firstDay: body.firstDay,
      days: body.days,
      bannerUploadId: body.bannerUploadId,
      renewsId: body.renewsId,
      returnUrl: process.env.CHECKOUT_RETURN_URL || undefined,
      payWith: payWithFrom(body),
    },
    adapt: ({ booking }: { booking: unknown }) => booking,
  });
}
