import type {
  OrganizerWalletApi,
  PayoutAccountApi,
  WalletTransactionApi,
  WalletTransactionType,
  WithdrawalApi,
} from "@/lib/types/money";

/*
 * v2's wallet on the payouts screens. v2 keeps no lifetime totals (they read
 * zero) and only the account number's last four digits (all the screens show).
 */

export interface WalletV2 {
  pendingKobo: number;
  availableKobo: number;
  inFlightKobo: number;
  currency: string;
  pending: { eventId: string; eventName: string; dateId: string; endsAt: string; amountKobo: number; availableAt: string }[];
  payoutAccount: { bankName: string; accountName: string; accountLast4: string; withdrawFrom: string } | null;
  minWithdrawalKobo: number;
}

export interface WithdrawalV2 {
  id: string;
  status: "queued" | "sending" | "paid" | "failed";
  amountKobo: number;
  feeKobo: number;
  sentKobo: number;
  currency: string;
  bankName: string;
  accountName: string;
  accountLast4: string;
  createdAt: string;
  finishedAt: string | null;
}

export interface WalletEntryV2 {
  id: string;
  kind: string;
  label: string;
  direction: "in" | "out" | "move";
  balance: "pending" | "available" | "in_flight";
  amountKobo: number;
  currency: string;
  eventId: string | null;
  eventName?: string;
  orderId: string | null;
  withdrawalId: string | null;
  createdAt: string;
}

export const toWallet = (wallet: WalletV2): OrganizerWalletApi => ({
  _id: "",
  organizerUserId: "",
  pendingBalanceKobo: wallet.pendingKobo,
  availableBalanceKobo: Math.max(0, wallet.availableKobo),
  reservedBalanceKobo: wallet.inFlightKobo,
  /* A refund after a payout can take available below zero: that's owed. */
  owingBalanceKobo: Math.max(0, -wallet.availableKobo),
  lifetimeGrossSalesKobo: 0,
  lifetimePlatformFeesKobo: 0,
  lifetimeWithdrawnKobo: 0,
  lifetimeRefundedKobo: 0,
  currency: "NGN",
  createdAt: "",
  updatedAt: "",
});

export const toPayoutAccount = (account: NonNullable<WalletV2["payoutAccount"]>): PayoutAccountApi => ({
  _id: "",
  bankCode: "",
  bankName: account.bankName,
  accountNumber: account.accountLast4,
  accountName: account.accountName,
  /* Paystack resolved the name and the owner confirmed by email. */
  kycStatus: "verified",
  verifiedAt: null,
});

const WITHDRAWAL_STATUS: Record<WithdrawalV2["status"], WithdrawalApi["status"]> = {
  queued: "reserved",
  sending: "processing",
  paid: "completed",
  failed: "failed",
};

export const toWithdrawal = (withdrawal: WithdrawalV2): WithdrawalApi => ({
  _id: withdrawal.id,
  payoutAccountId: "",
  amountKobo: withdrawal.amountKobo,
  status: WITHDRAWAL_STATUS[withdrawal.status] ?? "processing",
  createdAt: withdrawal.createdAt,
});

const ENTRY_TYPE: Record<string, WalletTransactionType> = {
  sale: "ticket_sale",
  resale: "ticket_sale",
  stall_fee: "stall_fee",
  stall_sale: "stall_sale",
  refund: "refund",
  payback_refund: "refund",
  cancellation_cost: "adjustment",
  withdrawal: "withdrawal",
  payout_fee: "platform_fee",
  withdrawal_returned: "withdrawal_reversal",
  payback: "adjustment",
};

/* Lines that only repeat another: money leaving in-flight for the bank (the
   withdrawal already showed it), and a date's money becoming ready. */
const HIDDEN_KINDS = new Set(["payout", "settlement"]);

export const toTransactions = (entries: WalletEntryV2[], wallet: WalletV2): WalletTransactionApi[] => {
  const settledEvents = new Set(
    entries.filter((entry) => entry.kind === "settlement" && entry.eventId).map((entry) => entry.eventId as string),
  );
  const readyAt = new Map<string, string>();
  for (const date of wallet.pending) {
    if (!readyAt.has(date.eventId)) readyAt.set(date.eventId, date.availableAt);
  }
  return entries
    .filter((entry) => !HIDDEN_KINDS.has(entry.kind))
    .map((entry) => {
      const out = entry.direction === "out" || (entry.kind === "withdrawal" && entry.direction === "move");
      const waiting = entry.balance === "pending" && !(entry.eventId && settledEvents.has(entry.eventId));
      return {
        _id: entry.id,
        walletId: "",
        type: ENTRY_TYPE[entry.kind] ?? "adjustment",
        amountKobo: out ? -entry.amountKobo : entry.amountKobo,
        bucket: entry.balance === "pending" ? "pending" : "available",
        status: waiting ? "pending_settlement" : "settled",
        settlementEligibleAt: waiting && entry.eventId ? (readyAt.get(entry.eventId) ?? null) : null,
        eventId: entry.eventId ? { _id: entry.eventId, name: entry.eventName ?? "" } : null,
        ticketId: null,
        description: entry.label,
        createdAt: entry.createdAt,
      } satisfies WalletTransactionApi;
    });
};
