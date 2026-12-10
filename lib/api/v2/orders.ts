import { backendData } from "@/lib/api/backend";
import type { OrderSummaryV2 } from "@/lib/api/v2/types";
import type { PaymentAttemptApi, PaymentAttemptStatus } from "@/lib/types/money";

/* Payment history is short, so the BFF reads it whole (up to this many) and
   pages it for the web's numbered pagination. */
const MAX_ORDERS = 500;

export const fetchAllOrders = async () => {
  const orders: OrderSummaryV2[] = [];
  let cursor: string | undefined;
  do {
    const page = await backendData<{ items: OrderSummaryV2[]; nextCursor: string | null }>(
      "get",
      "/me/orders",
      { params: { limit: 50, cursor } },
    );
    orders.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor && orders.length < MAX_ORDERS);
  return orders;
};

const statusOf = (status: string): PaymentAttemptStatus => {
  switch (status) {
    case "paid":
    case "refund_due":
    case "refunded":
      return "success";
    case "pending":
      return "initialized";
    case "cancelled":
      return "abandoned";
    default:
      return "expired";
  }
};

export const toPaymentAttempt = (order: OrderSummaryV2): PaymentAttemptApi => ({
  _id: order.id,
  reference: order.paymentReference ?? "",
  provider: "paystack",
  kind: order.kind === "resale" ? "ticket_resale_purchase" : "ticket_purchase",
  status: statusOf(order.status),
  eventId: { _id: order.eventId, name: order.eventName },
  currency: "NGN",
  amountKobo: order.totalKobo,
  fulfillmentStatus: order.paidAt ? "done" : order.status === "pending" ? "pending" : "failed",
  failureReason: order.status === "refund_due" ? "This payment is being refunded." : "",
  createdAt: order.createdAt,
  updatedAt: order.paidAt ?? order.createdAt,
});
