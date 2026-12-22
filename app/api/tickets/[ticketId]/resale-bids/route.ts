import { backendData } from "@/lib/api/backend";
import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toKobo, toNaira } from "@/lib/api/v2/events";
import { onePage } from "@/lib/api/v2/paginate";
import { toResaleBids } from "@/lib/api/v2/resale";
import type { ResaleOptionsV2, WalletDateV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ ticketId: string }> };

/** The holder's offers, and what they may list for. ticketId is their ticket. */
export async function GET(_request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  try {
    const [options, ticket] = await Promise.all([
      backendData<ResaleOptionsV2>("get", `/tickets/${encodeURIComponent(ticketId)}/resale`),
      backendData<WalletDateV2>("get", `/tickets/${encodeURIComponent(ticketId)}`),
    ]);
    return ok({
      ...onePage(toResaleBids(ticketId, ticket.eventId, options)),
      rules: {
        canList: options.canList,
        reason: options.reason ?? "",
        maxPriceNaira: toNaira(options.maxPriceKobo),
      },
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}

/** A buyer's offer. From the marketplace, so ticketId is the listing's id. */
export async function POST(request: NextRequest, { params }: Params) {
  const { ticketId: listingId } = await params;
  const body = (await readBody(request)) as { amountNaira?: number };
  return proxy(request, "post", `/resale/${encodeURIComponent(listingId)}/bids`, {
    body: { amountKobo: toKobo(Number(body.amountNaira) || 0) },
  });
}
