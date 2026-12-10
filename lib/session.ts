import { cookies } from "next/headers";

/**
 * The Next.js BFF layer's own session cookie. It holds v2's tokens so the
 * browser never sees them. v2 itself stays bearer-only and has no notion of
 * cookies.
 */
const SESSION_COOKIE = "vera_session";
/* Between a verified code and a finished profile, v2 hands out a signup
   token. It stays server-side like the session, and expires with v2's own
   30 minutes. */
const SIGNUP_COOKIE = "vera_signup";
const SIGNUP_MAX_AGE_SECONDS = 30 * 60;
/* The refresh token is what keeps someone signed in; v2 ends idle sessions
   on its own schedule, so the cookie only needs to outlive the longest one. */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds when the access token stops working. */
  accessTokenExpiresAt: number;
}

/** v2's SessionTokens, as returned by sign-in, sign-up and refresh. */
export interface SessionTokensV2 {
  sessionId: string;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

export const toSession = (tokens: SessionTokensV2): Session => ({
  accessToken: tokens.accessToken,
  refreshToken: tokens.refreshToken,
  accessTokenExpiresAt: Date.parse(tokens.accessTokenExpiresAt),
});

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

export const getSession = async (): Promise<Session | null> => {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<Session>;

    /* A v1 cookie ({ token, refreshToken }) has no access token field: its
       tokens mean nothing to v2, so it reads as signed out. */
    if (!parsed.accessToken || !parsed.refreshToken) {
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      accessTokenExpiresAt: Number(parsed.accessTokenExpiresAt) || 0,
    };
  } catch {
    return null;
  }
};

export const setSession = async (session: Session) => {
  const store = await cookies();
  store.set(SESSION_COOKIE, JSON.stringify(session), cookieOptions(SESSION_MAX_AGE_SECONDS));
};

export const clearSession = async () => {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
};

export const getSignupToken = async (): Promise<string | null> => {
  const store = await cookies();
  return store.get(SIGNUP_COOKIE)?.value ?? null;
};

export const setSignupToken = async (token: string) => {
  const store = await cookies();
  store.set(SIGNUP_COOKIE, token, cookieOptions(SIGNUP_MAX_AGE_SECONDS));
};

export const clearSignupToken = async () => {
  const store = await cookies();
  store.delete(SIGNUP_COOKIE);
};
