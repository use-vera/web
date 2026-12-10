"use client";

import AuthField from "@/components/auth/auth-field";
import AuthHeader from "@/components/auth/auth-header";
import Button from "@/components/ui/button";
import OtpInput from "@/components/ui/otp-input";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useRegister, useRequestCode, useVerifyCode } from "@/lib/hooks/use-auth";
import { cn } from "@/lib/utils";
import axios from "axios";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Step = "email" | "code" | "name";

interface EmailCodeFlowProps {
  title: string;
  subtitle: string;
  action: string;
  onSuccess: () => void;
  /** The "Already have an account? / Don't have one?" line. */
  switchLine: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

/**
 * Signing in and signing up are one flow on v2: an emailed code proves the
 * address, then a new email adds a name. There are no passwords (decision 7).
 */
const EmailCodeFlow = ({
  title,
  subtitle,
  action,
  onSuccess,
  switchLine,
  className,
  footer,
}: EmailCodeFlowProps) => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const requestCode = useRequestCode();
  const verifyCode = useVerifyCode();
  const register = useRegister();

  const waiting = step === "code" && resendAt > now;

  /* A ticking clock only while the resend countdown is showing. */
  useEffect(() => {
    if (!waiting) {
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  const sendCode = async () => {
    try {
      const receipt = await requestCode.mutateAsync({ email });
      setResendAt(Date.now() + receipt.resendInSeconds * 1000);
      setNow(Date.now());
      setCode("");
      setStep("code");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't send a code. Try again."));
    }
  };

  const checkCode = async (entered = code) => {
    if (entered.length !== 6 || verifyCode.isPending) {
      return;
    }
    try {
      const result = await verifyCode.mutateAsync({ email, code: entered });
      if (result.status === "signed_in") {
        onSuccess();
      } else {
        setStep("name");
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "That code didn't work. Try again."));
      setCode("");
    }
  };

  const finish = async () => {
    try {
      await register.mutateAsync({ fullName });
      onSuccess();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't create your account."));
      /* The signup token lapsed (30 minutes): start again from the email. */
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setStep("email");
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (step === "email") {
      void sendCode();
    } else if (step === "code") {
      void checkCode();
    } else {
      void finish();
    }
  };

  const pending = requestCode.isPending || verifyCode.isPending || register.isPending;
  const heading =
    step === "code"
      ? { title: "Check your email.", subtitle: `We sent a 6-digit code to ${email}.` }
      : step === "name"
        ? { title: "What should we call you?", subtitle: "Your name shows on your tickets." }
        : { title, subtitle };
  const buttonLabel = step === "email" ? "Send code" : step === "code" ? action : "Create account";
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6 p-6 pt-10", className)}>
      <AuthHeader title={heading.title} subtitle={heading.subtitle} />

      <div className="flex flex-col gap-4">
        {step === "email" ? (
          <AuthField
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
        ) : null}

        {step === "code" ? (
          <OtpInput
            label="Sign-in code"
            value={code}
            onChange={setCode}
            onComplete={(full) => void checkCode(full)}
            disabled={verifyCode.isPending}
            autoFocus
          />
        ) : null}

        {step === "name" ? (
          <AuthField
            label="Full name"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your name"
            required
            maxLength={120}
            autoFocus
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          variant="ink"
          type="submit"
          disabled={pending}
          className="h-14 w-full justify-center rounded-full text-base"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              {buttonLabel}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        {step === "code" ? (
          <p className="text-sm text-muted-foreground">
            {waiting ? (
              `You can ask for a new code in ${secondsLeft}s.`
            ) : (
              <button
                type="button"
                onClick={() => void sendCode()}
                className="font-semibold text-foreground underline underline-offset-2"
              >
                Send a new code
              </button>
            )}{" "}
            <button
              type="button"
              onClick={() => setStep("email")}
              className="font-semibold text-foreground underline underline-offset-2"
            >
              Use a different email
            </button>
          </p>
        ) : step === "email" ? (
          <p className="text-sm text-muted-foreground">{switchLine}</p>
        ) : null}
      </div>

      {footer}
    </form>
  );
};

export default EmailCodeFlow;
