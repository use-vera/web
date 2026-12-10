import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchMyEvents, pageOf, saleToTicket, type SaleV2 } from "@/lib/api/v2/organizer";
import { NextRequest } from "next/server";

/* v2 lists sales per event; this page shows every event's together, newest
   first, from each event's latest 100. Read a few events at a time. */
const PER_EVENT = 100;
const AT_ONCE = 6;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const search = query.get("search")?.trim().toLowerCase() ?? "";
  const status = query.get("status") ?? "all";

  try {
    const events = await fetchMyEvents();
    const rows: ReturnType<typeof saleToTicket>[] = [];
    for (let start = 0; start < events.length; start += AT_ONCE) {
      const batch = events.slice(start, start + AT_ONCE);
      const pages = await Promise.all(
        batch.map((event) =>
          backendData<{ items: SaleV2[] }>("get", `/events/${event.id}/sales`, { params: { limit: PER_EVENT } }),
        ),
      );
      batch.forEach((event, index) => {
        rows.push(...pages[index].items.map((sale) => saleToTicket(event, sale)));
      });
    }
    const filtered = rows
      .filter((row) => status === "all" || row.status === status)
      .filter((row) => {
        if (!search) return true;
        const name = typeof row.eventId === "string" ? "" : row.eventId.name;
        return [row.attendeeName, row.ticketCategoryName, name].some((value) => value?.toLowerCase().includes(search));
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return ok(pageOf(filtered, query.get("page"), query.get("limit")));
  } catch (error) {
    return forwardBackendError(error);
  }
}
