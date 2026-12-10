import { currentUserId } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok, unauthorizedResponse } from "@/lib/api/route-helpers";
import { EXPORT_FILES, fetchExportCsv, readExport, toExportFile } from "@/lib/api/v2/exports";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ eventId: string }> };

/** The event's two live files, as its exports. */
export async function GET(_request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  const userId = await currentUserId();
  if (!userId) return unauthorizedResponse();

  try {
    const rows = await Promise.all(
      EXPORT_FILES.map(async (file) => readExport(eventId, file, await fetchExportCsv(eventId, file, userId)).row),
    );
    return ok({
      items: rows,
      page: 1,
      limit: rows.length,
      totalItems: rows.length,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}

/** "New export": builds the matching file afresh (finance is the sales file). */
export async function POST(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  const userId = await currentUserId();
  if (!userId) return unauthorizedResponse();
  const body = (await readBody(request)) as { kind?: string };
  const file = toExportFile(body.kind ?? "attendees");

  try {
    return ok(readExport(eventId, file, await fetchExportCsv(eventId, file, userId, true)).row, "Export ready");
  } catch (error) {
    return forwardBackendError(error);
  }
}
