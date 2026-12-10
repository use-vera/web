import { ROUTES } from "@/lib/utils";

/**
 * One kind of account signs in on the web: there are no merchant accounts
 * since vendors went with v2. The role type stays so the auth views keep one
 * place to read their copy and routes from.
 */
export type AuthRole = "attendee";

export type AuthView = "sign-in" | "sign-up";

interface AuthViewCopy {
  title: string;
  subtitle: string;
  action: string;
}

export const AUTH_COPY: Record<AuthRole, Record<AuthView, AuthViewCopy>> = {
  attendee: {
    "sign-in": {
      title: "Good to see you again.",
      subtitle: "Sign in to grab your ticket.",
      action: "Sign in",
    },
    "sign-up": {
      title: "Create your account.",
      subtitle: "Takes a few seconds, then you can grab your ticket.",
      action: "Create account",
    },
  },
};

export const AUTH_ROUTES: Record<AuthRole, Record<AuthView, string>> = {
  attendee: { "sign-in": ROUTES.SIGN_IN, "sign-up": ROUTES.SIGN_UP },
};

/** Where someone lands when they have nowhere particular to go back to. */
export const POST_AUTH_ROUTE: Record<AuthRole, string> = {
  attendee: "/",
};
