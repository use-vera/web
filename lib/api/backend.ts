import axios, { type AxiosRequestConfig } from "axios";
import serverHttp from "@/lib/api/server-http";
import {
  getSession,
  setSession,
  toSession,
  type Session,
  type SessionTokensV2,
} from "@/lib/session";

/**
 * Every call the BFF makes to v2 goes through here. It attaches the session's
 * access token, refreshes it before it lapses (v2's last 15 minutes), and
 * retries once if v2 still says 401.
 *
 * Server-only: imported from Route Handlers and Server Components, never from
 * client code.
 */

type Method = "get" | "post" | "put" | "patch" | "delete";
type AuthMode = "required" | "optional" | "none";

export interface BackendOptions {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  /** required: 401 without a session. optional: send it when there is one. */
  auth?: AuthMode;
  responseType?: AxiosRequestConfig["responseType"];
  /** Extra headers v2 reads, such as Idempotency-Key. */
  headers?: Record<string, string>;
}

/** The v2 envelope: { success: true, data }. */
export interface V2Envelope<T> {
  success: true;
  data: T;
}

/** Thrown when a call needs a session and there isn't a usable one. */
export class NoSessionError extends Error {
  constructor() {
    super("Sign in required");
  }
}

/* Refresh early so a token never expires in flight. */
const REFRESH_MARGIN_MS = 30_000;
/* v2 lets a replaced refresh token fail quietly for 10 seconds (a race, not
   theft). Remembering each rotation for that long lets parallel requests in
   this process, still carrying the old cookie, share the new tokens instead of
   each spending the old one. */
const ROTATION_MEMORY_MS = 10_000;

const inflight = new Map<string, Promise<Session | null>>();
const rotated = new Map<string, { session: Session | null; at: number }>();

const forgetOldRotations = () => {
  const now = Date.now();
  for (const [token, entry] of rotated) {
    if (now - entry.at > ROTATION_MEMORY_MS) {
      rotated.delete(token);
    }
  }
};

const requestRefresh = async (refreshToken: string): Promise<Session | null> => {
  try {
    const response = await serverHttp.post<V2Envelope<{ session: SessionTokensV2 }>>(
      "/auth/refresh",
      { refreshToken },
    );
    return toSession(response.data.data.session);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return null;
    }
    throw error;
  }
};

const refresh = async (session: Session): Promise<Session | null> => {
  forgetOldRotations();
  const remembered = rotated.get(session.refreshToken);
  if (remembered) {
    return remembered.session;
  }

  let pending = inflight.get(session.refreshToken);
  if (!pending) {
    pending = requestRefresh(session.refreshToken).finally(() =>
      inflight.delete(session.refreshToken),
    );
    inflight.set(session.refreshToken, pending);
  }

  const next = await pending;
  rotated.set(session.refreshToken, { session: next, at: Date.now() });

  if (next) {
    /* Server Components can't write cookies; the next Route Handler call
       will refresh again from the rotation memory or v2's grace. */
    await setSession(next).catch(() => undefined);
  }
  return next;
};

/**
 * The current session with an access token that is good for a while yet, or
 * null when there is none. A session v2 has ended is not cleared here: a race
 * across server instances looks the same for a few seconds, and /api/auth/me
 * clears a cookie that is really dead.
 */
export const getUsableSession = async (): Promise<Session | null> => {
  const session = await getSession();
  if (!session) {
    return null;
  }
  if (session.accessTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS) {
    return session;
  }
  return refresh(session);
};

const send = (method: Method, path: string, options: BackendOptions, session: Session | null) => {
  const config: AxiosRequestConfig = {
    params: options.params,
    responseType: options.responseType,
    headers: {
      ...options.headers,
      ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
  };

  return method === "get" || method === "delete"
    ? serverHttp[method](path, { ...config, data: method === "delete" ? options.body : undefined })
    : serverHttp[method](path, options.body ?? {}, config);
};

/** Calls v2 and returns its response body (the envelope, or raw text for files). */
export const backend = async <T = unknown>(
  method: Method,
  path: string,
  options: BackendOptions = {},
): Promise<T> => {
  const auth = options.auth ?? "required";
  const session = auth === "none" ? null : await getUsableSession();

  if (auth === "required" && !session) {
    throw new NoSessionError();
  }

  try {
    const response = await send(method, path, options, session);
    return response.data as T;
  } catch (error) {
    const expired =
      session && axios.isAxiosError(error) && error.response?.status === 401;
    if (!expired) {
      throw error;
    }

    const renewed = await refresh(session);
    if (!renewed) {
      if (auth === "optional") {
        const response = await send(method, path, options, null);
        return response.data as T;
      }
      throw new NoSessionError();
    }
    const response = await send(method, path, options, renewed);
    return response.data as T;
  }
};

/** Calls v2 and returns just `data` from its envelope. */
export const backendData = async <T>(
  method: Method,
  path: string,
  options: BackendOptions = {},
): Promise<T> => (await backend<V2Envelope<T>>(method, path, options)).data;

/**
 * The signed-in person's id, read from the access token the BFF itself set.
 * For keying server-side caches only: v2 checks the token on every call.
 */
export const currentUserId = async (): Promise<string | null> => {
  const session = await getUsableSession();
  const payload = session?.accessToken.split(".")[1];
  if (!payload) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: unknown };
    return typeof claims.sub === "string" ? claims.sub : null;
  } catch {
    return null;
  }
};
