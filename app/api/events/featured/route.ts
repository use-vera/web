import { backendData, getUsableSession } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { cardToEvent } from "@/lib/api/v2/events";
import type { EventCardV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/**
 * Events their organizers paid to feature today, and only those. Home has
 * them for someone signed in (in their city); anyone else sees them all.
 */
export async function GET(request: NextRequest) {
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 50));

  try {
    if (await getUsableSession()) {
      const home = await backendData<{ featured: EventCardV2[] }>("get", "/home", {
        params: { tz: "Africa/Lagos" },
      });
      return ok(home.featured.slice(0, limit).map(cardToEvent));
    }

    const { items } = await backendData<{ items: EventCardV2[] }>("get", "/featured", { auth: "optional" });
    return ok(items.slice(0, limit).map(cardToEvent));
  } catch (error) {
    return forwardBackendError(error);
  }
}
