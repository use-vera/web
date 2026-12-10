import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Emails a code to the account's address; saving a payout account needs it. */
export async function POST(request: NextRequest) {
  return proxy(request, "post", "/me/payout-account/code");
}
