import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { CheckoutInputError, resolveAddOns, resolveTier, toPurchase } from "@/lib/api/v2/checkout";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import type { OrderV2 } from "@/lib/api/v2/types";
import type { TicketPurchasePayload } from "@/lib/types/event";
import { NextRequest, NextResponse } from "next/server";

/**
 * Starts a checkout. The web picks a tier and extras by what it shows; v2
 * wants the date, tier and variant ids, so the event page is read first.
 * Prices, fees and the total are v2's: nothing priced here is sent.
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/events/[eventId]/tickets/initialize">,
) {
  const { eventId } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as TicketPurchasePayload & { dateId?: string };

  try {
    const page = await fetchEventPage(eventId, body.dateId);
    if (!page.date) {
      throw new CheckoutInputError("This event has no dates left.", "DATE_OVER", 409);
    }
    const tier = resolveTier(page, body.ticketCategoryId);
    const addOns = resolveAddOns(page, body.addOns);

    const { order } = await backendData<{ order: OrderV2 }>("post", `/events/${encodeURIComponent(eventId)}/checkout`, {
      body: {
        dateId: page.date.id,
        tierId: tier.id,
        quantity: Math.min(10, Math.max(1, Math.floor(Number(body.quantity) || 1))),
        attendeeName: body.attendeeName?.slice(0, 140) || undefined,
        promoCode: body.promoCode || undefined,
        addOns: addOns.map(({ variantId, quantity }) => ({ variantId, quantity })),
        returnUrl: process.env.CHECKOUT_RETURN_URL || undefined,
        payWith: payWithFrom(body),
      },
    });

    return ok(
      toPurchase(order, page.manage ? page.manage.platformFeeBps / 100 : 5, page.event.feeMode),
    );
  } catch (error) {
    if (error instanceof CheckoutInputError) {
      return NextResponse.json(
        { success: false, message: error.message, code: error.code, details: null },
        { status: error.status },
      );
    }
    return forwardBackendError(error);
  }
}
