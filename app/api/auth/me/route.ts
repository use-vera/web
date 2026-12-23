import { backendData, getUsableSession, NoSessionError } from "@/lib/api/backend";
import { ok } from "@/lib/api/route-helpers";
import { toAuthUser, type UserV2 } from "@/lib/api/v2/user";
import { clearSession, getSession } from "@/lib/session";
import axios from "axios";

const signedOut = () => ok({ user: null }, "No active session");

export async function GET() {
  if (!(await getSession())) {
    return signedOut();
  }

  /* v2 has ended this session (signed out elsewhere, or expired): drop the
     dead cookie so the page stops sending it. */
  if (!(await getUsableSession())) {
    await clearSession();
    return signedOut();
  }

  try {
    const { user } = await backendData<{ user: UserV2 }>("get", "/me");
    return ok({ user: toAuthUser(user) }, "Session fetched");
  } catch (error) {
    if (
      error instanceof NoSessionError ||
      (axios.isAxiosError(error) && error.response?.status === 401)
    ) {
      await clearSession();
    }
    return signedOut();
  }
}
