import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { CheckoutInputError, resolveAddOns, resolveTier } from "@/lib/api/v2/checkout";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { toNaira } from "@/lib/api/v2/events";
import type { PromoCheckV2 } from "@/lib/api/v2/types";
import type { PromoCodePreviewApi, PromoCodePreviewPayload } from "@/lib/types/event";
import { NextRequest, NextResponse } from "next/server";

/**
 * What a code takes off the order being held. v2 checks the code and prices
 * a ticket code per ticket; an extras code is worked out here from the
 * extras' prices, as a preview only. v2 prices the real order at checkout.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/events/[eventId]/promo-codes/preview">) {
  const { eventId } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as PromoCodePreviewPayload;
  const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));

  try {
    const page = await fetchEventPage(eventId);
    const tier = resolveTier(page, body.ticketCategoryId);
    const addOns = resolveAddOns(page, body.addOns);
    const check = await backendData<PromoCheckV2>(
      "post",
      `/events/${encodeURIComponent(eventId)}/promo-codes/check`,
      { body: { code: String(body.code ?? "").trim(), tierId: tier.id } },
    );

    const ticketsKobo = tier.priceKobo * quantity;
    const addOnsKobo = addOns.reduce((sum, item) => sum + item.priceKobo * item.quantity, 0);
    let discountKobo: number;
    if (check.appliesTo === "ticket") {
      discountKobo = (check.unitPrice?.discountKobo ?? 0) * quantity;
    } else {
      /* Like v2's pricing: per unit, a percentage or a fixed kobo amount, never more than the unit. */
      discountKobo = addOns.reduce((sum, item) => {
        const perUnit =
          check.discountType === "percent"
            ? Math.round((item.priceKobo * check.discountValue) / 100)
            : Math.min(item.priceKobo, check.discountValue);
        return sum + perUnit * item.quantity;
      }, 0);
    }
    const subtotalKobo = ticketsKobo + addOnsKobo;

    const preview: PromoCodePreviewApi = {
      code: check.code,
      appliesTo: check.appliesTo,
      discountType: check.discountType,
      /* A fixed amount is kobo in v2 and naira on the web. */
      discountValue: check.discountType === "fixed" ? toNaira(check.discountValue) : check.discountValue,
      discountNaira: toNaira(discountKobo),
      needsAddOn: check.appliesTo === "addons" && addOns.length === 0,
      subtotalNaira: toNaira(subtotalKobo),
      totalNaira: toNaira(Math.max(0, subtotalKobo - discountKobo)),
    };
    return ok(preview);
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
