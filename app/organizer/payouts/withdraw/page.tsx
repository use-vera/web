"use client";

import { OrganizerField } from "@/components/organizer/organizer-field";
import OtpInput from "@/components/ui/otp-input";
import {
  DESK,
  Eyebrow,
  PageHeader,
  PANEL,
  SectionLabel,
  SELECT_FIELD,
} from "@/components/organizer/organizer-primitives";
import Badge from "@/components/ui/badge";
import Button from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { formatNairaAmount } from "@/lib/format-currency";
import {
  useBanks,
  usePayoutAccount,
  usePreviewPayoutAccount,
  useRequestWithdrawal,
  useRequestPayoutAccountCode,
  useSavePayoutAccount,
  useWallet,
  useWithdrawals,
} from "@/lib/hooks/use-money";
import { koboToNaira, nairaToKobo } from "@/lib/types/money";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const newWithdrawalKey = () =>
  `wd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const CHIP =
  "flex h-10 items-center rounded-full border-[1.5px] border-border px-4 text-sm font-semibold transition-colors hover:border-foreground";
const CHIP_ON = "border-foreground bg-foreground text-background";

const WithdrawPage = () => {
  const router = useRouter();
  const walletQuery = useWallet();
  const accountQuery = usePayoutAccount();
  const banksQuery = useBanks();
  const withdrawalsQuery = useWithdrawals(1);

  const preview = usePreviewPayoutAccount();
  const saveAccount = useSavePayoutAccount();
  const requestCode = useRequestPayoutAccountCode();
  const withdraw = useRequestWithdrawal();

  const [amount, setAmount] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  /* v2 saves a payout account only with a code emailed to the account's owner. */
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  /* One key per withdrawal attempt: a retry of the same tap can't send twice. */
  const [withdrawalKey, setWithdrawalKey] = useState(newWithdrawalKey);

  const wallet = walletQuery.data;
  const account = accountQuery.data;
  const availableNaira = koboToNaira(wallet?.availableBalanceKobo ?? 0);
  const amountNaira = Number(amount) || 0;
  const canWithdraw =
    Boolean(account) && amountNaira > 0 && amountNaira <= availableNaira;

  const quickAmounts = [100_000, 500_000, 1_000_000].filter(
    (value) => value <= availableNaira,
  );

  /* The bank check runs on demand rather than per keystroke. It is a real
     lookup against the bank, not a format check. */
  const checkAccount = async () => {
    try {
      await preview.mutateAsync({ bankCode, accountNumber });
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Couldn't find that account. Check the number.",
        ),
      );
    }
  };

  const sendCode = async () => {
    try {
      await requestCode.mutateAsync();
      setCodeSent(true);
      toast.success("We emailed you a code to confirm it's you");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't send a code. Try again."));
    }
  };

  const confirmAccount = async () => {
    try {
      await saveAccount.mutateAsync({ bankCode, accountNumber, code });
      toast.success("Payout account saved");
      setShowAccountForm(false);
      setCodeSent(false);
      setCode("");
      preview.reset();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't save that account"));
    }
  };

  const submit = async () => {
    try {
      await withdraw.mutateAsync({ amountKobo: nairaToKobo(amountNaira), idempotencyKey: withdrawalKey });
      setWithdrawalKey(newWithdrawalKey());
      toast.success(`${formatNairaAmount(amountNaira)} on its way`);
      router.push("/organizer/payouts");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't start that withdrawal"));
    }
  };

  return (
    <div className={DESK}>
      <PageHeader
        back={{ href: "/organizer/payouts", label: "Payouts" }}
        lead="send it to your"
        accent="bank."
        description="Move cleared earnings to your account."
      />

      <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 w-full lg:max-w-[640px] lg:flex-1">
          <Card className={cn(PANEL, "gap-0 py-0")}>
            <div className="p-4 sm:p-5">
              <SectionLabel>How much</SectionLabel>
              {walletQuery.isLoading ? (
                <Skeleton className="h-16 w-full rounded-md" />
              ) : (
                <>
                  <div className="flex h-20 items-center gap-2 rounded-[22px] border-[1.5px] border-border px-5 transition-colors focus-within:border-foreground">
                    <span className="text-3xl font-extrabold text-muted-foreground">
                      ₦
                    </span>
                    <input
                      value={
                        amount ? Number(amount).toLocaleString("en-NG") : ""
                      }
                      onChange={(input) =>
                        setAmount(input.target.value.replace(/[^0-9]/g, ""))
                      }
                      inputMode="numeric"
                      placeholder="0"
                      aria-label="Amount to withdraw in naira"
                      className="w-full bg-transparent text-[40px] font-extrabold tracking-[-0.04em] tabular-nums outline-none placeholder:text-muted-foreground/50"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickAmounts.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setAmount(String(value))}
                        className="cursor-pointer"
                      >
                        <span
                          className={cn(
                            CHIP,
                            Number(amount) === value && CHIP_ON,
                          )}
                        >
                          {formatNairaAmount(value)}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableNaira))}
                      className="cursor-pointer"
                    >
                      <span
                        className={cn(
                          CHIP,
                          Number(amount) === availableNaira &&
                            availableNaira > 0 &&
                            CHIP_ON,
                        )}
                      >
                        All {formatNairaAmount(availableNaira)}
                      </span>
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {formatNairaAmount(availableNaira)} available. Pending
                    earnings clear after each event ends.
                  </p>
                  {amountNaira > availableNaira ? (
                    <p className="mt-2 text-[13px] font-semibold text-destructive">
                      That is more than you have available.
                    </p>
                  ) : null}
                </>
              )}
            </div>

            <hr className="ticket-perforation" />

            <div className="flex items-center gap-3.5 p-4 sm:p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                <Wallet className="h-[17px] w-[17px]" />
              </span>
              <div className="min-w-0 flex-1">
                {accountQuery.isLoading ? (
                  <Skeleton className="h-8 w-48 rounded-md" />
                ) : account ? (
                  <>
                    <div className="truncate text-[13px] font-semibold">
                      {account.bankName} ••••{account.accountNumber.slice(-4)}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">
                      {account.accountName}
                    </div>
                  </>
                ) : (
                  <div className="text-[13px] text-muted-foreground">
                    No payout account yet.
                  </div>
                )}
              </div>
              <Button
                size="sm"
                variant="line"
                className="h-10 shrink-0"
                onClick={() => setShowAccountForm((current) => !current)}
              >
                {account ? "Change" : "Add account"}
              </Button>
            </div>
          </Card>

          {showAccountForm ? (
            <Card className={cn(PANEL, "mt-3.5 gap-0 py-0")}>
              <div className="px-5 py-4 sm:px-6 sm:py-5">
                <div className="text-[17px] leading-snug font-bold">
                  {account ? "Change payout account" : "Add a payout account"}
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  We check the name on the account before anything is sent.
                </p>
              </div>
              <hr className="ticket-perforation" />
              <div className="p-4 sm:p-5">
                <div className="flex flex-col gap-3.5 sm:flex-row">
                  <label className="flex-1">
                    <SectionLabel>Bank</SectionLabel>
                    <div className="relative">
                      <select
                        value={bankCode}
                        aria-label="Bank"
                        onChange={(input) => {
                          setBankCode(input.target.value);
                          preview.reset();
                        setCodeSent(false);
                          setCodeSent(false);
                        }}
                        className={SELECT_FIELD}
                      >
                        <option value="">Select a bank…</option>
                        {(banksQuery.data ?? []).map((bank) => (
                          <option key={bank.code} value={bank.code}>
                            {bank.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    </div>
                  </label>
                  <label className="flex-1">
                    <SectionLabel>Account number</SectionLabel>
                    <OrganizerField
                      value={accountNumber}
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="0123456789"
                      className="tabular-nums"
                      onChange={(input) => {
                        setAccountNumber(
                          input.target.value.replace(/[^0-9]/g, ""),
                        );
                        preview.reset();
                        setCodeSent(false);
                      }}
                    />
                  </label>
                </div>

                {preview.data ? (
                  <div className="mt-3.5 flex items-center gap-3 rounded-[20px] bg-accent p-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold text-accent-foreground">
                        {preview.data.accountName}
                      </div>
                      <div className="truncate text-xs text-accent-foreground/85">
                        {preview.data.bankName}
                      </div>
                    </div>
                    {codeSent ? null : (
                      <Button
                        variant="ink"
                        size="sm"
                        className="h-9 shrink-0 text-xs"
                        loading={requestCode.isPending}
                        onClick={sendCode}
                      >
                        Use this account
                      </Button>
                    )}
                  </div>
                ) : null}

                {preview.data && codeSent ? (
                  <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1">
                      <span className="mb-2 block text-sm font-bold">Code from your email</span>
                      <OtpInput label="Code from your email" value={code} onChange={setCode} autoFocus />
                    </div>
                    <Button
                      variant="ink"
                      className="h-12 shrink-0"
                      loading={saveAccount.isPending}
                      disabled={code.length !== 6}
                      onClick={confirmAccount}
                    >
                      Save account
                    </Button>
                  </div>
                ) : null}

                {preview.data ? null : (
                  <Button
                    size="sm"
                    variant="line"
                    className="mt-3.5 h-11"
                    loading={preview.isPending}
                    disabled={!bankCode || accountNumber.length < 10}
                    onClick={checkAccount}
                  >
                    Check account
                  </Button>
                )}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="w-full lg:w-[360px] lg:shrink-0">
          <Card className={cn(PANEL, "gap-0 py-0")}>
            <div className="p-4 sm:p-5">
              <Eyebrow>Withdrawing</Eyebrow>
              <div className="mt-1.5 text-3xl font-bold tracking-[-0.02em] tabular-nums">
                {formatNairaAmount(amountNaira)}
              </div>
            </div>
            <hr className="ticket-perforation" />
            <div className="flex flex-col gap-2.5 px-5 py-4 sm:px-6 sm:py-5">
              {[
                [
                  "To",
                  account
                    ? `${account.bankName} ••••${account.accountNumber.slice(-4)}`
                    : "No account yet",
                ],
                ["Arrives", "24–48 hours"],
                [
                  "Left available",
                  formatNairaAmount(Math.max(0, availableNaira - amountNaira)),
                ],
              ].map(([key, value]) => (
                <div key={key} className="flex justify-between text-[13px]">
                  <span className="text-muted-foreground">{key}</span>
                  <span className="font-semibold tabular-nums">{value}</span>
                </div>
              ))}
            </div>
            <div className="border-t-[1.5px] border-border px-5 py-4 sm:px-6 sm:py-5">
              <Button
                variant="ink"
                size="lg"
                className="w-full"
                disabled={!canWithdraw}
                loading={withdraw.isPending}
                onClick={submit}
              >
                {amountNaira > 0
                  ? `Withdraw ${formatNairaAmount(amountNaira)}`
                  : "Withdraw"}
              </Button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted-foreground">
                Held as reserved until your bank confirms. Failed transfers
                return to available.
              </p>
            </div>
          </Card>

          <Card className={cn(PANEL, "mt-3 gap-0 py-0")}>
            <div className="px-5 py-4 sm:px-6 sm:py-5">
              <div className="text-[17px] leading-snug font-bold">
                Recent withdrawals
              </div>
            </div>
            <hr className="ticket-perforation" />
            <div className="px-5 py-1 pb-2.5">
              {withdrawalsQuery.isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton
                    key={index}
                    className="my-2.5 h-10 w-full rounded-md"
                  />
                ))
              ) : (withdrawalsQuery.data?.items ?? []).length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  Nothing withdrawn yet.
                </p>
              ) : (
                (withdrawalsQuery.data?.items ?? []).map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold tabular-nums">
                        {formatNairaAmount(koboToNaira(item.amountKobo))}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {new Intl.DateTimeFormat("en-NG", {
                          day: "numeric",
                          month: "short",
                        }).format(new Date(item.createdAt))}
                      </div>
                    </div>
                    <Badge
                      variant={
                        item.status === "completed" ? "default" : "outline"
                      }
                      className={cn(
                        "capitalize",
                        item.status === "failed" &&
                          "border-destructive/60 text-destructive",
                      )}
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default WithdrawPage;
