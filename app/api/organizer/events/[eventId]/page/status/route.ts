import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toEditorPage } from "@/lib/api/v2/pages";
import type { PageV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/** Puts the page live, or takes it down. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { status?: string };
  const action = body.status === "published" ? "publish" : "unpublish";
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/page/${action}`, {
    adapt: ({ page }: { page: PageV2 }) => toEditorPage(eventId, page),
  });
}
