import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { toTransactions, type WalletEntryV2, type WalletV2 } from "@/lib/api/v2/wallet";
import { NextRequest } from "next/server";

/* v2 pages the history by cursor; the screen pages by number, walked in order. */
const MAX_LIMIT = 100;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const page = Math.max(1, Number(query.get("page")) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.get("limit")) || 20));
  const type = query.get("type") ?? "all";

  try {
    const wallet = await backendData<WalletV2>("get", "/me/wallet");
    let cursor: string | undefined;
    let entries: WalletEntryV2[] = [];
    for (let walked = 0; walked < page; walked += 1) {
      const result = await backendData<{ items: WalletEntryV2[]; next: string }>("get", "/me/wallet/activity", {
        params: { limit, cursor },
      });
      entries = result.items;
      cursor = result.next || undefined;
      if (!cursor) break;
    }
    const items = toTransactions(entries, wallet).filter((item) => type === "all" || item.type === type);
    return ok({
      items,
      page,
      limit,
      totalItems: items.length,
      totalPages: cursor ? page + 1 : page,
      hasNextPage: Boolean(cursor),
      hasPrevPage: page > 1,
    });
  } catch (error) {
    return forwardBackendError(error);
  }
}
