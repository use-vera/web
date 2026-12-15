import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/** A vendor's profile and catalogue. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ vendorId: string }> }) {
  const { vendorId } = await params;
  return proxy(request, "get", `/vendors/${encodeURIComponent(vendorId)}`);
}
