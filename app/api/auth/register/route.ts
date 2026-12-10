import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { webDevice } from "@/lib/api/v2/device";
import { toAuthUser, type UserV2 } from "@/lib/api/v2/user";
import {
  clearSignupToken,
  getSignupToken,
  setSession,
  toSession,
  type SessionTokensV2,
} from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

/** Finishes a new account: the email was proven by the code, this adds the name. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { fullName?: unknown };
  const signupToken = await getSignupToken();

  if (!signupToken) {
    return NextResponse.json(
      {
        success: false,
        message: "Your code has expired. Ask for a new one.",
        code: "SIGNUP_TOKEN_INVALID",
        details: null,
      },
      { status: 401 },
    );
  }

  try {
    const result = await backendData<{ session: SessionTokensV2; user: UserV2 }>(
      "post",
      "/auth/signup",
      {
        auth: "none",
        body: {
          signupToken,
          fullName: typeof body.fullName === "string" ? body.fullName.trim() : "",
          device: webDevice(request),
        },
      },
    );

    await clearSignupToken();
    await setSession(toSession(result.session));
    return ok({ user: toAuthUser(result.user) }, "Account created");
  } catch (error) {
    return forwardBackendError(error);
  }
}
