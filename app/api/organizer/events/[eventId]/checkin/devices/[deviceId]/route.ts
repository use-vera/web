import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** Switches a door phone off; its later uploads are refused. */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string; deviceId: string }> },
) {
  const { eventId, deviceId } = await params;
  return proxy(
    request,
    "delete",
    `/events/${encodeURIComponent(eventId)}/check-in/devices/${encodeURIComponent(deviceId)}`,
  );
}
