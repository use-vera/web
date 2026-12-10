import { backend } from "@/lib/api/backend";
import { ok } from "@/lib/api/route-helpers";
import { clearSession, getSession } from "@/lib/session";

/** Ends this browser's session in v2 (it takes effect at once), then drops the cookie. */
export async function POST() {
  const session = await getSession();

  if (session) {
    await backend("post", "/auth/signout", {
      auth: "none",
      body: { refreshToken: session.refreshToken },
    }).catch(() => null);
  }

  await clearSession();
  return ok(null, "Signed out");
}
