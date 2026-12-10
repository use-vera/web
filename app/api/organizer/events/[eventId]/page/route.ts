import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toEditorPage, toEditorState } from "@/lib/api/v2/pages";
import type { PageEditorV2, PageV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ eventId: string }> };

/** The page builder's starting point. */
export async function GET(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/page`, {
    adapt: (editor: PageEditorV2) => toEditorState(eventId, editor),
  });
}

/** Saves what changed: slug, theme, blocks and SEO. v2 checks every block. */
export async function PUT(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  const body = (await readBody(request)) as Record<string, unknown>;
  const allowed = Object.fromEntries(
    ["slug", "theme", "blocks", "seo"].filter((key) => body[key] !== undefined).map((key) => [key, body[key]]),
  );
  return proxy(request, "put", `/events/${encodeURIComponent(eventId)}/page`, {
    body: allowed,
    adapt: ({ page }: { page: PageV2 }) => toEditorPage(eventId, page),
  });
}
