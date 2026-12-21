import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Someone reached an event's page through its ad. v2 checks what it's given. */
export async function POST(request: NextRequest) {
  const { adId, format, visitorId, arrived } = (await readBody(request)) as Record<string, unknown>;
  return proxy(request, "post", "/ads/visits", { auth: "optional", body: { adId, format, visitorId, arrived } });
}
