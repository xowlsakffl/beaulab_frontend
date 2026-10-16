"use client";

import { useId, useRef, useEffect, useState } from "react";
import { InputField, Spinner } from "@beaulab/ui-admin";

export function useChallengeExpired(expiresAt: string) {
  const [now, setNow] = useState(() => Date.now());
  const deadline = Date.parse(expiresAt);
  useEffect(() => {
    const remaining = Date.parse(expiresAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), Math.max(0, remaining));
    return () => window.clearTimeout(timeout);
  }, [expiresAt]);
  return !Number.isFinite(deadline) || deadline <= now;
}

export function TotpCodeInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  pending = false,
  label = "인증 코드",
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  pending?: boolean;
  label?: string;
  error?: string | null;
}) {
  const id = useId();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const previousValue = useRef(value);
  useEffect(() => {
    if (!pending && previousValue.current && !value) inputs.current[0]?.focus({ preventScroll: true });
    previousValue.current = value;
  }, [value, pending]);
  function update(index: number, text: string) {
    if (disabled || pending) return;
    const digits = text.replace(/\D/g, "").slice(0, 6);
    if (text && !digits) return;
    const start = digits.length === 6 ? 0 : index;
    const next = value.padEnd(6, " ").split("");
    if (!digits) next[index] = " ";
    else
      [...digits].forEach((digit, offset) => {
        if (start + offset < 6) next[start + offset] = digit;
      });
    const nextValue = next.join("").trimEnd();
    onChange(nextValue);
    if (digits) inputs.current[Math.min(start + digits.length, 5)]?.focus();
    if (/^\d{6}$/.test(nextValue)) onComplete?.(nextValue);
  }
  return (
    <fieldset disabled={disabled} aria-busy={pending} className="min-w-0">
      <legend className="mb-3 text-sm font-medium text-gray-700">{label}</legend>
      <div className="relative">
        <div className={`grid w-full grid-cols-2 gap-5 ${pending ? "opacity-40" : ""}`}>
          {[0, 1].map((group) => (
            <div key={group} className="grid min-w-0 grid-cols-3 gap-2">
              {Array.from({ length: 3 }, (_, position) => {
                const index = group * 3 + position;
                return (
                  <InputField
                    key={index}
                    id={`${id}-${index}`}
                    ref={(element) => {
                      inputs.current[index] = element;
                    }}
                    aria-label={`${label} ${index + 1}번째 숫자`}
                    aria-describedby={error ? `${id}-error` : undefined}
                    error={!!error}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    pattern="[0-9]"
                    maxLength={6}
                    required
                    disabled={disabled}
                    readOnly={pending}
                    density="comfortable"
                    className="aspect-square h-auto! rounded-md px-0 py-0 text-center text-lg font-medium tabular-nums"
                    value={value[index]?.trim() ?? ""}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => update(index, event.target.value)}
                    onPaste={(event) => {
                      event.preventDefault();
                      update(index, event.clipboardData.getData("text"));
                    }}
                    onKeyDown={(event) => {
                      if (pending || disabled) return;
                      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                        event.preventDefault();
                        inputs.current[Math.max(0, Math.min(5, index + (event.key === "ArrowLeft" ? -1 : 1)))]?.focus();
                      } else if (event.key === "Backspace" && !value[index]?.trim() && index > 0) {
                        event.preventDefault();
                        update(index - 1, "");
                        inputs.current[index - 1]?.focus();
                      }
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        {pending && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Spinner className="size-5 text-brand-500" label="인증 중" />
          </div>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-error-500">
          {error}
        </p>
      )}
    </fieldset>
  );
}
