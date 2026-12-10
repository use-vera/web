import { backend, type BackendOptions, type V2Envelope } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { NextRequest } from "next/server";

/**
 * Most BFF routes are the same shape: forward to v2 with the session, then
 * turn v2's `data` into the shape the web's services already read. Keeping it
 * in one place stops the route handlers from drifting apart.
 */
export const proxy = async (
  request: NextRequest,
  method: "get" | "post" | "put" | "patch" | "delete",
  path: string,
  options: {
    forwardQuery?: boolean;
    body?: unknown;
    params?: BackendOptions["params"];
    auth?: BackendOptions["auth"];
    /** v2's `data` to the web's shape. Defaults to passing it through. */
    adapt?: (data: never) => unknown;
  } = {},
) => {
  const params = {
    ...(options.forwardQuery ? Object.fromEntries(request.nextUrl.searchParams.entries()) : {}),
    ...options.params,
  };

  try {
    const envelope = await backend<V2Envelope<unknown> | undefined>(method, path, {
      body: options.body,
      params,
      auth: options.auth,
    });
    const data = envelope?.data ?? null;
    return ok(options.adapt ? options.adapt(data as never) : data);
  } catch (error) {
    return forwardBackendError(error);
  }
};

/** Reads a JSON body, tolerating an empty one (a bodyless POST is valid here). */
export const readBody = async (request: NextRequest) => {
  try {
    return await request.json();
  } catch {
    return {};
  }
};
