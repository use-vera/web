import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const ROUTES = Object.freeze({
  DOWNLOAD: "/download",
  TICKETS: "/tickets",
  ACCOUNT: "/account/tickets",
  ORGANIZER: "/organizer",
  VENDOR: "/vendor",
  SIGN_IN: "/sign-in",
  SIGN_UP: "/sign-up",
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
