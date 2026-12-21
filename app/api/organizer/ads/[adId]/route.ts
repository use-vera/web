import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** One ad in full: by format and by day. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ adId: string }> }) {
  return proxy(request, "get", `/me/ads/${encodeURIComponent((await params).adId)}`);
}
