import { proxy } from "@/lib/api/organizer-proxy";
import type { NigerianBankApi } from "@/lib/types/money";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return proxy(request, "get", "/banks", { adapt: ({ items }: { items: NigerianBankApi[] }) => items });
}
