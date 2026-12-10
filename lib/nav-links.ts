import type { PosterTone } from "@/components/vera/event-poster";
import { Megaphone, type LucideIcon } from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
}

export interface NavMenuItem extends NavLink {
  description: string;
  /* The header menus show each item as a coloured tile, in the poster tones. */
  icon: LucideIcon;
  tone: PosterTone;
}

export interface NavMenu {
  label: string;
  items: NavMenuItem[];
}

export const navLinks: NavLink[] = [
  { href: "/events", label: "Events & Tickets" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About Us" },
];

/**
 * The people who earn on Vera share one nav entry instead of each taking a
 * slot in a header that is already full.
 */
export const navMenus: NavMenu[] = [
  {
    label: "Sell on Vera",
    items: [
      {
        href: "/for-organizers",
        icon: Megaphone,
        tone: "green",
        label: "For Organizers",
        description: "List your event, sell tickets, run the door.",
      },
    ],
  },
];

/** Every routable nav destination, for mobile menus and active-state checks. */
export const allNavLinks: NavLink[] = [
  ...navLinks,
  ...navMenus.flatMap((menu) => menu.items),
];
