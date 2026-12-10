import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toDevice, type DeviceV2 } from "@/lib/api/v2/devices";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ eventId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  return proxy(request, "get", `/events/${encodeURIComponent(eventId)}/check-in/devices`, {
    adapt: ({ items }: { items: DeviceV2[] }) => ({ items: items.map(toDevice) }),
  });
}

/** Registers this phone as one of the event's doors. */
export async function POST(request: NextRequest, { params }: Params) {
  const { eventId } = await params;
  const body = (await readBody(request)) as { label?: string };
  return proxy(request, "post", `/events/${encodeURIComponent(eventId)}/check-in/devices`, {
    body: { name: String(body.label ?? "Door").trim().slice(0, 60) || "Door" },
    adapt: ({ device }: { device: DeviceV2 }) => toDevice(device),
  });
}
