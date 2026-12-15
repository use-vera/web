import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { NextRequest } from "next/server";

/* The signed-in person's vendor profile and catalogue. 404 VENDOR_NOT_FOUND until they set one up. */
export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me/vendor");
}

export async function PUT(request: NextRequest) {
  return proxy(request, "put", "/me/vendor", { body: await readBody(request) });
}
