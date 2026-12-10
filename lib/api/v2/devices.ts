import type { CheckInDeviceApi } from "@/lib/services/door.service";

export interface DeviceV2 {
  id: string;
  name: string;
  lastSeenAt?: string | null;
  revokedAt: string | null;
  admitted: number;
}

export const toDevice = (device: DeviceV2): CheckInDeviceApi => ({
  _id: device.id,
  label: device.name,
  lastSeenAt: device.lastSeenAt ?? null,
  revokedAt: device.revokedAt,
  admitted: device.admitted,
});
