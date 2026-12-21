import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** The ways this person can pay, and the cards they've saved. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/payment-options");
}
