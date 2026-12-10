import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchUpgradeOptions } from "@/lib/api/v2/upgrade";
import { NextRequest } from "next/server";

type Params = { params: Promise<{ ticketId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { ticketId } = await params;
  try {
    return ok(await fetchUpgradeOptions(ticketId));
  } catch (error) {
    return forwardBackendError(error);
  }
}
