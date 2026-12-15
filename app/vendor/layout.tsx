"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { ShopGate } from "@/components/vendor/shop-gate";
import { CalendarSearch, ShoppingBag, Store, Tent } from "lucide-react";

const NAV = [
  { href: "/vendor", label: "Shop", icon: Store },
  { href: "/vendor/catalogue", label: "Catalogue", icon: ShoppingBag },
  { href: "/vendor/stalls", label: "Stalls", icon: Tent },
  { href: "/vendor/events", label: "Find events", icon: CalendarSearch },
];

const VendorLayout = ({ children }: { children: React.ReactNode }) => (
  <DashboardShell
    nav={NAV}
    role="Vendor"
    primaryAction={{ href: "/vendor/catalogue/new", label: "Add item" }}
    redirectTo="/vendor"
    signedOutLead="sign in to sell at"
    signedOutAccent="events."
    signedOutDescription="Set up your shop, get invited to events, pay for your stall and sell to the people there."
  >
    <ShopGate>{children}</ShopGate>
  </DashboardShell>
);

export default VendorLayout;
