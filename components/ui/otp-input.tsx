"use client";

import { cn } from "@/lib/utils";
import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once all the digits are in, e.g. to submit straight away. */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Names the group for screen readers, e.g. "Sign-in code". */
  label: string;
  className?: string;
}

/**
 * A code typed one digit per box. Typing moves on, Backspace moves back,
 * arrows move between boxes, and pasting (or the phone's one-time-code
 * suggestion) fills every box at once.
 */
const OtpInput = ({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  autoFocus,
  label,
  className,
}: OtpInputProps) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? "");

  const focus = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(length - 1, index))];
    target?.focus();
    target?.select();
  };

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) {
      onComplete?.(clean);
    }
    return clean;
  };

  const handleInput = (index: number, raw: string) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) {
      return;
    }
    /* More than one digit arrives when the phone fills the code in. */
    if (typed.length > 1) {
      const filled = commit(value.slice(0, index) + typed);
      focus(filled.length);
      return;
    }
    const next = (value.slice(0, index) + typed + value.slice(index + 1)).slice(0, length);
    commit(next);
    focus(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (digits[index]) {
        commit(value.slice(0, index) + value.slice(index + 1));
        focus(index);
      } else if (index > 0) {
        commit(value.slice(0, index - 1) + value.slice(index));
        focus(index - 1);
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focus(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const filled = commit(event.clipboardData.getData("text"));
    focus(filled.length);
  };

  return (
    <div role="group" aria-label={label} className={cn("flex gap-2 sm:gap-2.5", className)}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => handleInput(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={length}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digit ${index + 1} of ${length}`}
          className={cn(
            "aspect-square w-full min-w-0 max-w-14 rounded-2xl border-[1.5px] border-border bg-transparent text-center text-2xl font-bold tabular-nums text-foreground caret-primary transition-colors",
            "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none",
            "disabled:cursor-not-allowed disabled:opacity-50",
            digit && "border-foreground/60",
          )}
        />
      ))}
    </div>
  );
};

export default OtpInput;
