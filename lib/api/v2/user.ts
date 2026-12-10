import type { AuthUser } from "@/lib/types/auth";

/** v2's User (GET /me), the fields the web reads. */
export interface UserV2 {
  id: string;
  email: string;
  fullName: string;
  handle: string | null;
  avatarUrl: string;
  bio: string;
  title: string;
  city: string;
  phoneNumber: string;
  onboardingCompleted: boolean;
  createdAt: string;
}

export const toAuthUser = (user: UserV2): AuthUser => ({
  _id: user.id,
  fullName: user.fullName,
  email: user.email,
  avatarUrl: user.avatarUrl || undefined,
});

/** The settings dialog's profile (ProfileApi in lib/services/profile.service). */
export const toProfile = (user: UserV2) => ({
  ...toAuthUser(user),
  phoneNumber: user.phoneNumber,
  title: user.title,
  bio: user.bio,
  city: user.city,
});

/** The fields v2's PATCH /me takes; anything else would be UNKNOWN_FIELD. */
const PROFILE_FIELDS = ["fullName", "avatarUrl", "bio", "title", "city", "phoneNumber"] as const;

export const toProfilePatch = (body: Record<string, unknown>) =>
  Object.fromEntries(
    PROFILE_FIELDS.filter((field) => typeof body[field] === "string").map((field) => [
      field,
      body[field],
    ]),
  );
