"use client";

import EmailCodeFlow from "@/components/auth/email-code-flow";
import { AUTH_COPY, type AuthRole } from "@/lib/auth-roles";
import Link from "next/link";

interface SignInViewProps {
  onSuccess: () => void;
  /** Modal use: swap the panel in place. */
  onSwitchToSignUp?: () => void;
  /** Page use: the sign-up page for this role. */
  switchToSignUpHref?: string;
  role?: AuthRole;
  className?: string;
  /** Slot under the form, for the other role's entrance. */
  footer?: React.ReactNode;
}

const linkClass = "font-semibold text-foreground underline underline-offset-2";

const SignInView = ({
  onSuccess,
  onSwitchToSignUp,
  switchToSignUpHref,
  role = "attendee",
  className,
  footer,
}: SignInViewProps) => {
  const copy = AUTH_COPY[role]["sign-in"];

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
          Don&apos;t have an account?{" "}
          {switchToSignUpHref ? (
            <Link href={switchToSignUpHref} className={linkClass}>
              Create one
            </Link>
          ) : (
            <button type="button" onClick={onSwitchToSignUp} className={linkClass}>
              Create one
            </button>
          )}
        </>
      }
    />
  );
};

export default SignInView;
