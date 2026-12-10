export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface CodeReceipt {
  email: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

export interface RequestCodePayload {
  email: string;
}

export interface VerifyCodePayload {
  email: string;
  code: string;
}

/** A known email is signed in; a new one still needs a name. */
export type VerifyCodeResponse =
  | { status: "signed_in"; user: AuthUser }
  | { status: "needs_profile"; user: null };

export interface RegisterPayload {
  fullName: string;
}
