import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { NextRequest } from "next/server";

interface CodeReceipt {
  email: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

/** Emails a 6-digit sign-in code. v2 answers the same whether or not the email has an account. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown };

  try {
    const receipt = await backendData<CodeReceipt>("post", "/auth/code", {
      auth: "none",
      body: { email: typeof body.email === "string" ? body.email.trim() : "" },
    });
    return ok(receipt, "Code sent");
  } catch (error) {
    return forwardBackendError(error);
  }
}
