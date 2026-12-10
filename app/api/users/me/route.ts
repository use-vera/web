import { proxy, readBody } from "@/lib/api/organizer-proxy";
import { toProfile, toProfilePatch, type UserV2 } from "@/lib/api/v2/user";
import { NextRequest } from "next/server";

const adapt = ({ user }: { user: UserV2 }) => ({ user: toProfile(user) });

export async function GET(request: NextRequest) {
  return proxy(request, "get", "/me", { adapt });
}

export async function PATCH(request: NextRequest) {
  return proxy(request, "patch", "/me", {
    body: toProfilePatch(await readBody(request)),
    adapt,
  });
}
