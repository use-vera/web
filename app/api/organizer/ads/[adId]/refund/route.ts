import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** The money back for a banner that was turned down. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ adId: string }> }) {
  return proxy(request, "post", `/ads/${encodeURIComponent((await params).adId)}/refund`);
}
