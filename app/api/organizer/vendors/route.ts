import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** The vendor directory: q, category, city, shortlisted, page. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/vendors", { forwardQuery: true });
}
