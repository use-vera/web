import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Views and clicks on promoted events. v2 checks what it's given. */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { seen?: unknown };
  return proxy(request, "post", "/ads/seen", { auth: "optional", body: { seen: body.seen } });
}
