import { currentUserId } from "@/lib/api/backend";
import { forwardBackendError, unauthorizedResponse } from "@/lib/api/route-helpers";
import { fetchExportCsv, toExportFile } from "@/lib/api/v2/exports";
import { NextRequest } from "next/server";

/** The CSV itself, as an attachment. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ eventId: string; exportId: string }> },
) {
  const { eventId, exportId } = await params;
  const userId = await currentUserId();
  if (!userId) return unauthorizedResponse();
  const file = toExportFile(exportId);

  try {
    const text = await fetchExportCsv(eventId, file, userId);
    return new Response(text, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="vera-${file}-${eventId.slice(0, 8)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}
