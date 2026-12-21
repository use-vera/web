import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Today's promoted events for the top of the page, least seen first. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/ads/banners", { auth: "optional" });
}
