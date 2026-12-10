import { currentUserId } from "@/lib/api/backend";
import { forwardBackendError, ok, unauthorizedResponse } from "@/lib/api/route-helpers";
import { fetchExportCsv, readExport, toExportFile } from "@/lib/api/v2/exports";
import { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ eventId: string; exportId: string }> },
) {
  const { eventId, exportId } = await params;
  const userId = await currentUserId();
  if (!userId) return unauthorizedResponse();
  const file = toExportFile(exportId);

  try {
    return ok(readExport(eventId, file, await fetchExportCsv(eventId, file, userId)).preview);
  } catch (error) {
    return forwardBackendError(error);
  }
}
