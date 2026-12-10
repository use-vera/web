import axios from "axios";
import { NextResponse } from "next/server";
import { NoSessionError } from "@/lib/api/backend";

interface BackendErrorBody {
  success: false;
  message?: string;
  code?: string;
  details?: unknown;
}

/**
 * v2 errors come back as { success: false, message, code, details }, with a
 * message that is safe to show. Forward them with the same status so the
 * browser sees what v2 said. Anything else becomes a generic message: no
 * internals leak to the page.
 */
export const forwardBackendError = (error: unknown) => {
  if (error instanceof NoSessionError) {
    return unauthorizedResponse();
  }

  if (axios.isAxiosError(error) && error.response) {
    const body = error.response.data as BackendErrorBody | undefined;
    const retryAfter = error.response.headers?.["retry-after"];

    return NextResponse.json(
      {
        success: false,
        message: body?.message ?? "Something went wrong",
        code: body?.code ?? "INTERNAL",
        details: body?.details ?? null,
      },
      {
        status: error.response.status,
        headers: retryAfter ? { "Retry-After": String(retryAfter) } : undefined,
      },
    );
  }

  /* Not v2's answer: v2 is down, or the BFF itself failed. Logged without the
     request, which can carry tokens. */
  console.error("[bff] backend call failed:", error instanceof Error ? error.message : String(error));

  return NextResponse.json(
    { success: false, message: "Unable to reach the server", code: "UNAVAILABLE", details: null },
    { status: 502 },
  );
};

export const unauthorizedResponse = () =>
  NextResponse.json(
    { success: false, message: "Sign in required", code: "UNAUTHORIZED", details: null },
    { status: 401 },
  );

/** The web's own envelope, which every service in lib/services reads. */
export const ok = (data: unknown, message = "") =>
  NextResponse.json({ success: true, message, data });

/** A 4xx the BFF decides itself (bad input before it reaches v2). */
export const badRequest = (message: string, code = "VALIDATION_FAILED") =>
  NextResponse.json({ success: false, message, code, details: null }, { status: 400 });
