import { proxy } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

type Context = { params: Promise<{ vendorId: string }> };

export async function PUT(request: NextRequest, { params }: Context) {
  const { vendorId } = await params;
  return proxy(request, "put", `/vendors/${encodeURIComponent(vendorId)}/shortlist`);
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { vendorId } = await params;
  return proxy(request, "delete", `/vendors/${encodeURIComponent(vendorId)}/shortlist`);
}
