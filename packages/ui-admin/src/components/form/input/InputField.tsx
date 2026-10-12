"use client";

import React, { useId } from "react";
import { twMerge } from "tailwind-merge";

export interface InputProps extends React.ComponentPropsWithRef<"input"> {
  success?: boolean;
  error?: boolean;
  hint?: string;
  density?: "default" | "compact" | "comfortable";
}

export const InputField = ({
  type = "text",
  id,
  name,
  placeholder,
  value,
  defaultValue,
  onChange,
  onBlur,
  onClick,
  onKeyDown,
  readOnly = false,
  className = "",
  min,
  max,
  maxLength,
  inputMode,
  step,
  disabled = false,
  success = false,
  error = false,
  hint,
  density = "default",
  autoComplete = "off",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const inputClasses = twMerge(
    "w-full min-w-0 appearance-none rounded-md border px-2.5 py-1 text-[13px] leading-5 placeholder:text-gray-400 focus:outline-hidden focus:ring-3",
    density === "comfortable" ? "rounded-lg px-4 py-2.5 text-sm" : undefined,
    disabled
      ? "text-gray-500 border-gray-300 cursor-not-allowed   "
      : error
        ? "text-error-800 border-error-500 focus:ring-3 focus:ring-error-500/10  "
        : success
          ? "text-success-500 border-success-400 focus:ring-success-500/10 focus:border-success-300  "
          : "bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10    ",
    readOnly && !disabled ? "cursor-default" : undefined,
    className,
    density === "comfortable" ? "h-11" : "h-8",
  );

  const handleClick = (event: React.MouseEvent<HTMLInputElement>) => {
    onClick?.(event);

    if (disabled || readOnly || event.defaultPrevented) {
      return;
    }

    const dateLikeTypes = new Set(["date", "datetime-local", "time", "month", "week"]);
    if (!dateLikeTypes.has(type)) {
      return;
    }

    const inputElement = event.currentTarget as HTMLInputElement & {
      showPicker?: () => void;
    };

    inputElement.showPicker?.();
  };

  return (
    <div className="relative min-w-0">
      <input
        {...props}
        type={type}
        id={inputId}
        aria-invalid={error || ariaInvalid}
        aria-describedby={[ariaDescribedBy, hint ? hintId : undefined].filter(Boolean).join(" ") || undefined}
        name={name}
        placeholder={placeholder}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        onBlur={onBlur}
        onClick={handleClick}
        onKeyDown={onKeyDown}
        readOnly={readOnly}
        min={min}
        max={max}
        maxLength={maxLength}
        inputMode={inputMode}
        step={step}
        disabled={disabled}
        autoComplete={autoComplete}
        className={inputClasses}
      />

      {hint && (
        <p
          id={hintId}
          className={`mt-1.5 text-xs ${error ? "text-error-500" : success ? "text-success-500" : "text-gray-500"}`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default InputField;
