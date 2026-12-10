import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toPayoutAccount, type WalletV2 } from "@/lib/api/v2/wallet";
import { NextRequest } from "next/server";

/** The payout account, from the wallet (v2 has no separate read). */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/wallet", {
    adapt: (wallet: WalletV2) => (wallet.payoutAccount ? toPayoutAccount(wallet.payoutAccount) : null),
  });
}

/** Saves the account. v2 needs the code it emailed (POST /api/wallet/payout-account/code). */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { bankCode?: string; accountNumber?: string; code?: string };
  return proxy(request, "put", "/me/payout-account", {
    body: { bankCode: body.bankCode, accountNumber: body.accountNumber, code: body.code },
    adapt: ({ payoutAccount }: { payoutAccount: NonNullable<WalletV2["payoutAccount"]> }) =>
      toPayoutAccount(payoutAccount),
  });
}

export async function DELETE(request: NextRequest) {
  return proxy(request, "delete", "/me/payout-account", { adapt: () => ({ deleted: true }) });
}
