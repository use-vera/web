import { proxy } from "@/lib/api/organizer-proxy";
import { toCategory } from "@/lib/api/v2/events";
import type { CategoryV2 } from "@/lib/api/v2/types";
import { NextRequest } from "next/server";

/* No sign-in needed: the signed-out events page draws the category chips. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/categories", {
    auth: "none",
    adapt: ({ items }: { items: CategoryV2[] }) => items.map(toCategory),
  });
}
