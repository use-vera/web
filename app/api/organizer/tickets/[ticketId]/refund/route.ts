import { proxy } from "@/lib/api/organizer-proxy";
import { toNaira } from "@/lib/api/v2/events";
import type { PurchaseRefundApi } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ ticketId: string }> };

interface PurchaseRefundV2 {
  orderId: string;
  buyerName: string;
  tickets: number;
  refundKobo: number;
  costKobo: number;
}

const adapt = ({ refund }: { refund: PurchaseRefundV2 }): PurchaseRefundApi => ({
  orderId: refund.orderId,
  buyerName: refund.buyerName,
  tickets: refund.tickets,
  refundNaira: toNaira(refund.refundKobo),
  costNaira: toNaira(refund.costKobo),
});

/** What refunding this ticket's whole purchase would mean, for the confirm step. */
export async function GET(request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  return proxy(request, "get", `/tickets/${encodeURIComponent(ticketId)}/refund`, { adapt });
}

/** Refunds the whole purchase this ticket came from: every ticket in it stops working. */
export async function POST(request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  return proxy(request, "post", `/tickets/${encodeURIComponent(ticketId)}/refund`, { adapt });
}
