import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchAllOrders, toPaymentAttempt } from "@/lib/api/v2/orders";
import { NextRequest } from "next/server";

/** Your payments, newest first, as numbered pages. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const kind = query.get("kind") ?? "all";
  const limit = Math.min(100, Math.max(1, Number(query.get("limit")) || 20));

  try {
    const attempts = (await fetchAllOrders())
      .map(toPaymentAttempt)
      .filter((attempt) => kind === "all" || attempt.kind === kind);
    const totalPages = Math.max(1, Math.ceil(attempts.length / limit));
    const page = Math.min(totalPages, Math.max(1, Number(query.get("page")) || 1));
    return ok({
      items: attempts.slice((page - 1) * limit, page * limit),
      page,
      limit,
      totalItems: attempts.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}
