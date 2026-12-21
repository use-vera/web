import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Forgets a saved card, here and at Paystack. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ cardId: string }> }) {
  const { cardId } = await params;
  return proxy(request, "delete", `/me/cards/${encodeURIComponent(cardId)}`);
}
