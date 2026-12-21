import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** A new picture for a banner that was turned down. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ adId: string }> }) {
  const body = (await readBody(request)) as { bannerUploadId?: unknown };
  return proxy(request, "put", `/ads/${encodeURIComponent((await params).adId)}/banner`, {
    body: { bannerUploadId: body.bannerUploadId },
  });
}
