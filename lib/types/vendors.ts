/* Vendors at events, as v2 sends them (backend-v2/internal/vendors). The
   web's routes pass these through unchanged. */

export type VendorCategory = "food" | "drinks" | "fashion" | "art" | "beauty" | "services" | "other";
export type ItemKind = "made_to_order" | "ready_stock" | "service";

export const VENDOR_CATEGORIES: { value: VendorCategory; label: string }[] = [
  { value: "food", label: "Food" },
  { value: "drinks", label: "Drinks" },
  { value: "fashion", label: "Fashion" },
  { value: "art", label: "Art" },
  { value: "beauty", label: "Beauty" },
  { value: "services", label: "Services" },
  { value: "other", label: "Other" },
];

export const categoryLabel = (value: string) => VENDOR_CATEGORIES.find((c) => c.value === value)?.label ?? value;

export const ITEM_KIND_LABELS: Record<ItemKind, string> = {
  made_to_order: "Made to order",
  ready_stock: "Ready to take",
  service: "Services",
};

export interface Vendor {
  id: string;
  name: string;
  bio: string;
  city: string;
  categories: VendorCategory[];
  logoUrl: string;
  photos: string[];
  instagram: string;
  stallsCount: number;
  shortlisted: boolean;
  createdAt: string;
}

export interface VendorVariant {
  id?: string;
  name: string;
  stock: number | null;
}

export interface VendorItem {
  id: string;
  kind: ItemKind;
  name: string;
  description: string;
  photoUrl: string;
  priceKobo: number;
  adultOnly: boolean;
  sortOrder: number;
  variants: VendorVariant[];
}

export interface VendorPage {
  vendor: Vendor;
  items: VendorItem[];
}

export interface VendorDirectory {
  items: Vendor[];
  page: number;
  hasMore: boolean;
}

export interface DirectoryQuery {
  q?: string;
  category?: VendorCategory | "";
  city?: string;
  shortlisted?: boolean;
  page?: number;
}

export interface StallType {
  id: string;
  name: string;
  category: VendorCategory;
  feeKobo: number;
  veraFeeKobo: number;
  vendorPaysKobo: number;
  quantity: number;
  taken: number;
  left: number;
  confirmed: number;
  inProgress: number;
  includes: string;
  sortOrder: number;
}

export interface StallPlan {
  planned: boolean;
  acceptsRequests: boolean;
  payBy: string | null;
  eventStartsAt: string;
  types: StallType[];
}

export interface StallTypeInput {
  id?: string;
  name: string;
  category: VendorCategory;
  feeKobo: number;
  quantity: number;
  includes: string;
}

export interface StallPlanInput {
  acceptsRequests: boolean;
  payBy: string;
  types: StallTypeInput[];
}

export type StallStatus =
  | "invited"
  | "requested"
  | "awaiting_payment"
  | "confirmed"
  | "declined"
  | "expired"
  | "withdrawn"
  | "removed"
  | "cancelled";

export type StallAction = "accept" | "decline" | "approve" | "cancel" | "withdraw" | "remove" | "pay";

export interface StallPrice {
  feeKobo: number;
  veraFeeKobo: number;
  totalKobo: number;
}

export interface StallSummary {
  id: string;
  status: StallStatus;
  origin: "invite" | "request";
  note: string;
  closedReason: string;
  payBy: string;
  createdAt: string;
  confirmedAt: string | null;
  vendor?: { id: string; name: string; logoUrl: string; city: string; categories: VendorCategory[] };
  event?: { id: string; name: string; imageUrl: string; startsAt: string };
  stallType: { id?: string; name: string };
  price: StallPrice;
}

export interface Stall extends Omit<StallSummary, "vendor" | "event" | "stallType"> {
  respondedAt: string | null;
  closedAt: string | null;
  vendor: { id: string; name: string; logoUrl: string; city: string; categories: VendorCategory[] };
  event: { id: string; name: string; imageUrl: string; startsAt: string; status?: string };
  stallType: { id: string; name: string; category?: VendorCategory; includes?: string };
  payment: {
    id: string;
    status: "pending" | "paid" | "expired" | "cancelled" | "refund_due" | "refunded";
    amountKobo: number;
    reference: string;
    authorizationUrl: string | null;
    refundKobo: number;
    paidAt: string | null;
    holdExpiresAt: string;
  } | null;
  role: "organizer" | "vendor";
  youCan: StallAction[];
}

export interface InviteInput {
  vendorId: string;
  stallTypeId: string;
  note: string;
}

export interface StallActionInput {
  reason?: string;
  stallTypeId?: string;
}

export const toNaira = (kobo: number) => Math.round(kobo) / 100;

/* Where a stall stands, in the organiser's words. */
export const STAGE_LABELS: Record<StallStatus, string> = {
  invited: "Invited",
  requested: "Asked to join",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  declined: "Declined",
  expired: "Expired",
  withdrawn: "Withdrew",
  removed: "Removed",
  cancelled: "Cancelled",
};

export type Stage = "invited" | "requested" | "awaiting_payment" | "confirmed" | "closed";

export const stageOf = (status: StallStatus): Stage =>
  status === "invited" || status === "requested" || status === "awaiting_payment" || status === "confirmed" ? status : "closed";

/* ---- The vendor's own side ---- */

export interface VendorInput {
  name: string;
  bio: string;
  city: string;
  categories: VendorCategory[];
  logoUrl: string;
  photos: string[];
  instagram: string;
}

export interface ItemInput {
  kind: ItemKind;
  name: string;
  description: string;
  photoUrl: string;
  priceKobo: number;
  adultOnly: boolean;
  sortOrder?: number;
  /* stockWas is the count on screen before editing, so sales made meanwhile aren't undone. */
  variants: { name: string; stock: number | null; stockWas?: number | null }[];
}

export interface OpenEvent {
  id: string;
  name: string;
  imageUrl: string;
  city: string;
  startsAt: string;
  payBy: string;
}

/* A kind of stall as a vendor sees it: what it costs them, and whether any are left. */
export interface OfferedStall {
  id: string;
  name: string;
  category: VendorCategory;
  feeKobo: number;
  veraFeeKobo: number;
  vendorPaysKobo: number;
  left: number;
  includes: string;
}

export interface OpenEventPage {
  event: OpenEvent;
  hostName: string;
  stalls: OfferedStall[];
  stallId: string | null;
}

export interface RequestInput {
  stallTypeId: string;
  pitch: string;
}

/* Where a stall stands, in the vendor's words. */
export const VENDOR_STAGE_LABELS: Record<StallStatus, string> = {
  invited: "Invitation",
  requested: "Asked",
  awaiting_payment: "To pay",
  confirmed: "Confirmed",
  declined: "Declined",
  expired: "Expired",
  withdrawn: "Withdrew",
  removed: "Removed",
  cancelled: "Cancelled",
};
