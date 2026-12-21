import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Everything they've bought to promote their events, and how it's done. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/ads");
}
