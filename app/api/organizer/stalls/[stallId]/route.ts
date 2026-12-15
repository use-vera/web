import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** One stall, for its organiser. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ stallId: string }> }) {
  const { stallId } = await params;
  return proxy(request, "get", `/stalls/${encodeURIComponent(stallId)}`);
}
