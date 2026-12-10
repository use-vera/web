import { backend, backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import type { ResaleOptionsV2 } from "@/lib/api/v2/types";
import { NextRequest, NextResponse } from "next/server";

/**
 * The holder accepts or rejects an offer. The web names the holder's ticket;
 * v2 names the listing, so it's looked up first. Anything other than accept
 * or reject is a 404.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ ticketId: string; bidId: string; action: string }> },
) {
  const { ticketId, bidId, action } = await params;

  if (action !== "accept" && action !== "reject") {
    return NextResponse.json(
      { success: false, message: "Unknown action", code: "NOT_FOUND", details: null },
      { status: 404 },
    );
  }

  try {
    const options = await backendData<ResaleOptionsV2>("get", `/tickets/${encodeURIComponent(ticketId)}/resale`);
    if (!options.listing) {
      return NextResponse.json(
        { success: false, message: "This ticket isn't listed.", code: "NOT_LISTED", details: null },
        { status: 409 },
      );
    }
    await backend(
      "post",
      `/resale/${encodeURIComponent(options.listing.id)}/bids/${encodeURIComponent(bidId)}/${action}`,
    );
    return ok({ _id: bidId, status: action === "accept" ? "accepted" : "rejected" });
  } catch (error) {
    return forwardBackendError(error);
  }
}
