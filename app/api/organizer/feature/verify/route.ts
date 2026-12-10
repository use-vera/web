import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { badRequest } from "@/lib/api/route-helpers";
import { NextRequest } from "next/server";

/** Confirms a featured-days payment. paymentAttemptId is the booking. */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { paymentAttemptId?: string };
  if (!body.paymentAttemptId) {
    return badRequest("Missing the booking to check.");
  }
  return proxy(request, "post", `/featured/${encodeURIComponent(body.paymentAttemptId)}/verify`);
}
