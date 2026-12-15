import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/* Events taking requests from vendors. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/vendor-events");
}
