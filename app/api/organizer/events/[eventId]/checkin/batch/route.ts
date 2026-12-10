import { backendData } from "@/lib/api/backend";
import { readBody } from "@/lib/api/organizer-proxy";
import { badRequest, forwardBackendError, ok } from "@/lib/api/route-helpers";
import { isBarcode } from "@/lib/api/v2/door";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { NextRequest } from "next/server";

interface Entry {
  clientSeq: number;
  code: string;
  scannedAt: string;
  override?: boolean;
}

/**
 * Uploads what the door scanned offline. v2 settles each scan once by its id,
 * so a batch sent again changes nothing. Scanned barcodes and typed codes both
 * go. (v2 checks the venue only for online check-ins, so override has nothing
 * to switch off here.)
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { deviceId?: string; entries?: Entry[] };
  if (!body.deviceId) {
    return badRequest("Register this phone as a door before syncing.", "DEVICE_REQUIRED");
  }
  const entries = (body.entries ?? []).slice(0, 500);

  try {
    const page = await fetchEventPage(eventId);
    if (!page.date) {
      return badRequest("This event has no date to check in for.", "DATE_OVER");
    }
    const { results } = await backendData<{
      results: { clientScanId: string; outcome: "admitted" | "duplicate" | "rejected"; reason?: string }[];
    }>("post", `/events/${encodeURIComponent(eventId)}/dates/${page.date.id}/check-ins`, {
      body: {
        deviceId: body.deviceId,
        scans: entries.map((entry) => ({
          clientScanId: String(entry.clientSeq),
          ...(isBarcode(entry.code) ? { barcode: entry.code.trim() } : { code: entry.code.trim() }),
          scannedAt: entry.scannedAt,
        })),
      },
    });
    const count = (outcome: string) => results.filter((result) => result.outcome === outcome).length;
    return ok({
      results: results.map((result) => ({
        clientSeq: Number(result.clientScanId),
        result: result.outcome,
        message: result.reason || undefined,
      })),
      accepted: count("admitted"),
      duplicates: count("duplicate"),
      rejected: count("rejected"),
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}
