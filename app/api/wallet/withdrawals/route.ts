import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { onePage } from "@/lib/api/v2/paginate";
import { toWithdrawal, type WithdrawalV2 } from "@/lib/api/v2/wallet";
import { backendData } from "@/lib/api/backend";
import { badRequest, forwardBackendError, ok } from "@/lib/api/route-helpers";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/withdrawals", {
    adapt: ({ items }: { items: WithdrawalV2[] }) => onePage(items.map(toWithdrawal)),
  });
}

/** Sends money to the payout account. The browser's Idempotency-Key makes a retry the same withdrawal. */
export async function POST(request: NextRequest) {
  const key = request.headers.get("idempotency-key") ?? "";
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(key)) {
    return badRequest("Missing the withdrawal's key. Reload and try again.");
  }
  const body = (await readBody(request)) as { amountKobo?: number };
  try {
    const { withdrawal } = await backendData<{ withdrawal: WithdrawalV2 }>("post", "/me/withdrawals", {
      body: { amountKobo: Math.round(Number(body.amountKobo) || 0) },
      headers: { "Idempotency-Key": key },
    });
    return ok(toWithdrawal(withdrawal), "Withdrawal started");
  } catch (error) {
    return forwardBackendError(error);
  }
}
