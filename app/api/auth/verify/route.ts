import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { webDevice } from "@/lib/api/v2/device";
import { toAuthUser, type UserV2 } from "@/lib/api/v2/user";
import {
  clearSignupToken,
  setSession,
  setSignupToken,
  toSession,
  type SessionTokensV2,
} from "@/lib/session";
import { NextRequest } from "next/server";

interface VerifyResult {
  status: "signed_in" | "needs_profile";
  session?: SessionTokensV2;
  user?: UserV2;
  signupToken?: string;
}

/**
 * Checks the code. An existing account is signed in; a new email gets a
 * signup token, kept in an httpOnly cookie until the name is in.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown; code?: unknown };

  try {
    const result = await backendData<VerifyResult>("post", "/auth/code/verify", {
      auth: "none",
      body: {
        email: typeof body.email === "string" ? body.email.trim() : "",
        code: typeof body.code === "string" ? body.code.trim() : "",
        device: webDevice(request),
      },
    });

    if (result.status === "signed_in" && result.session && result.user) {
      await clearSignupToken();
      await setSession(toSession(result.session));
      return ok({ status: "signed_in", user: toAuthUser(result.user) }, "Signed in");
    }

    if (result.signupToken) {
      await setSignupToken(result.signupToken);
    }
    return ok({ status: "needs_profile", user: null });
  } catch (error) {
    return forwardBackendError(error);
  }
}
