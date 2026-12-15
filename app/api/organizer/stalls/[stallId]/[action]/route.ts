import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { badRequest } from "@/lib/api/route-helpers";
import { NextRequest } from "next/server";

/* What an organiser can do to a stall; v2 checks it's allowed at this stage. */
const ACTIONS = new Set(["approve", "decline", "cancel", "remove"]);

export async function POST(request: NextRequest, { params }: { params: Promise<{ stallId: string; action: string }> }) {
  const { stallId, action } = await params;
  if (!ACTIONS.has(action)) {
    return badRequest("That isn't something you can do to a stall.");
  }
  return proxy(request, "post", `/stalls/${encodeURIComponent(stallId)}/${action}`, { body: await readBody(request) });
}
