import { proxy } from "@/lib/api/organizer-proxy";
import { toWallet, type WalletV2 } from "@/lib/api/v2/wallet";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/wallet", { adapt: (wallet: WalletV2) => toWallet(wallet) });
}
