import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import type { CheckInConflict } from "@/lib/services/door.service";
import { NextRequest } from "next/server";

interface ConflictV2 {
  clientScanId: string;
  scannedAt: string;
  receivedAt: string;
  outcome: string;
  reason: string;
  deviceName: string;
  code: string | null;
  name: string;
  usedAt: string | null;
}

/** Offline scans that didn't let anyone in, for the current date. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  try {
    const page = await fetchEventPage(eventId);
    if (!page.date) {
      return ok({ items: [], totalItems: 0 });
    }
    const { items } = await backendData<{ items: ConflictV2[] }>(
      "get",
      `/events/${encodeURIComponent(eventId)}/dates/${page.date.id}/check-in/conflicts`,
    );
    const conflicts: CheckInConflict[] = items.map((item) => ({
      ticketCode: item.code ?? "",
      attendeeName: item.name,
      tier: "",
      admittedAt: item.usedAt,
      admittedLane: null,
      rescannedAt: item.scannedAt,
      rescannedLane: item.deviceName,
    }));
    return ok({ items: conflicts, totalItems: conflicts.length });
  } catch (error) {
    return forwardBackendError(error);
  }
}
