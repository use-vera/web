import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { pageTickets, walletToTickets } from "@/lib/api/v2/tickets";
import type { WalletDateV2 } from "@/lib/api/v2/types";
import type { MyTicketsQuery } from "@/lib/types/event";
import { NextRequest } from "next/server";

/** The signed-in person's tickets: upcoming first, then past, filtered and paged here. */
export async function GET(request: NextRequest) {
  const query = Object.fromEntries(request.nextUrl.searchParams.entries()) as MyTicketsQuery;

  try {
    const [upcoming, past] = await Promise.all([
      backendData<{ dates: WalletDateV2[] }>("get", "/me/tickets", { params: { when: "upcoming" } }),
      backendData<{ dates: WalletDateV2[] }>("get", "/me/tickets", { params: { when: "past" } }),
    ]);
    return ok(pageTickets(walletToTickets([...upcoming.dates, ...past.dates]), query));
  } catch (error) {
    return forwardBackendError(error);
  }
}
