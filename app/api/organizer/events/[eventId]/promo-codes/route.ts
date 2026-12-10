import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toNaira } from "@/lib/api/v2/events";
import { toPromoCode, type OrganizerPromoV2 } from "@/lib/api/v2/organizer";
import type { EventPromoCodesResponse } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

/** The event's codes, with uses; the total given away comes from the event's insights. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const path = `/events/${encodeURIComponent(eventId)}`;

  try {
    const [codes, insights] = await Promise.all([
      backendData<{ promoCodes: OrganizerPromoV2[] }>("get", `${path}/promo-codes`),
      backendData<{ discountsKobo: number }>("get", `${path}/insights`),
    ]);
    const items = codes.promoCodes.map(toPromoCode);
    const response: EventPromoCodesResponse = {
      items,
      givenAwayNaira: toNaira(insights.discountsKobo),
      paidUseCount: items.reduce((sum, code) => sum + code.usedCount, 0),
    };
    return ok(response);
  } catch (error) {
    return forwardBackendError(error);
  }
}
