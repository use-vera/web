import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

type Context = { params: Promise<{ itemId: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const { itemId } = await params;
  return proxy(
    request,
    "patch",
    `/me/vendor/items/${encodeURIComponent(itemId)}`,
    { body: await readBody(request) },
  );
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { itemId } = await params;
  return proxy(
    request,
    "delete",
    `/me/vendor/items/${encodeURIComponent(itemId)}`,
  );
}
