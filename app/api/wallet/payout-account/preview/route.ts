import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** The name on the account, from the bank, before saving it. */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { bankCode?: string; accountNumber?: string };
  return proxy(request, "post", "/me/payout-account/resolve", {
    body: { bankCode: body.bankCode, accountNumber: body.accountNumber },
  });
}
