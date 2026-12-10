"use client";

import EmailCodeFlow from "@/components/auth/email-code-flow";
import { AUTH_COPY, type AuthRole } from "@/lib/auth-roles";
import Link from "next/link";

interface SignUpViewProps {
  onSuccess: () => void;
  /** Modal use: swap the panel in place. */
  onSwitchToSignIn?: () => void;
  /** Page use: the sign-in page for this role. */
  switchToSignInHref?: string;
  role?: AuthRole;
  className?: string;
  /** Slot under the form, for the other role's entrance. */
  footer?: React.ReactNode;
}

const linkClass = "font-semibold text-foreground underline underline-offset-2";

const SignUpView = ({
  onSuccess,
  onSwitchToSignIn,
  switchToSignInHref,
  role = "attendee",
  className,
  footer,
}: SignUpViewProps) => {
  const copy = AUTH_COPY[role]["sign-up"];

  return (
    <EmailCodeFlow
      title={copy.title}
      subtitle={copy.subtitle}
      action={copy.action}
      onSuccess={onSuccess}
      className={className}
      footer={footer}
      switchLine={
        <>
          Already have an account?{" "}
          {switchToSignInHref ? (
            <Link href={switchToSignInHref} className={linkClass}>
              Sign in
            </Link>
          ) : (
            <button type="button" onClick={onSwitchToSignIn} className={linkClass}>
              Sign in
            </button>
          )}
        </>
      }
    />
  );
};

export default SignUpView;
