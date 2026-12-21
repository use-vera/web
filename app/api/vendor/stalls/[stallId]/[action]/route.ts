import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { badRequest } from "@/lib/api/route-helpers";
import { payWithFrom } from "@/lib/api/v2/pay-with";
import { NextRequest } from "next/server";

/* What a vendor can do to their stall; v2 checks it's allowed at this stage.
   "pay" starts a Paystack payment and "verify" checks on one. */
const ACTIONS = new Set(["accept", "decline", "withdraw", "pay", "verify"]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ stallId: string; action: string }> },
) {
  const { stallId, action } = await params;
  if (!ACTIONS.has(action)) {
    return badRequest("That isn't something you can do to a stall.");
  }
  const path = `/stalls/${encodeURIComponent(stallId)}/${action}`;
  if (action === "pay") {
    // The return address is the server's to choose, from v2's allowed list; never the browser's.
    return proxy(request, "post", path, {
      body: {
        returnUrl: process.env.CHECKOUT_RETURN_URL || undefined,
        payWith: payWithFrom(await readBody(request)),
      },
    });
  }
  if (action === "verify") {
    return proxy(request, "post", path);
  }
  const body = (await readBody(request)) as { reason?: unknown };
  return proxy(request, "post", path, {
    body: { reason: typeof body.reason === "string" ? body.reason : undefined },
  });
}
