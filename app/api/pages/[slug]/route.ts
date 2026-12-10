import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchPublicPage } from "@/lib/api/v2/public-page";
import { NextRequest } from "next/server";

/** Public. A published event page is the front door and needs no session. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    return ok(await fetchPublicPage(slug, request.nextUrl.searchParams.get("date")));
  } catch (error) {
    return forwardBackendError(error);
  }
}
