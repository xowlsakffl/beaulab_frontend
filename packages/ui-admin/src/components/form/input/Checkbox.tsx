"use client";

import { useEffect, useRef, type FC } from "react";
import { Minus } from "lucide-react";

interface CheckboxProps {
  label?: string;
  ariaLabel?: string;
  checked: boolean;
  className?: string;
  labelClassName?: string;
  id?: string;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
  indeterminate?: boolean;
  size?: "sm" | "md";
}

const Checkbox: FC<CheckboxProps> = ({
  label,
  ariaLabel,
  checked,
  id,
  onChange,
  className = "",
  labelClassName = "text-sm font-medium text-gray-800",
  disabled = false,
  readOnly = false,
  indeterminate = false,
  size = "md",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label
      className={`group inline-flex items-center ${size === "sm" ? "gap-2" : "space-x-3"} ${
        disabled ? "cursor-default opacity-70" : readOnly ? "cursor-default" : "cursor-pointer"
      }`}
    >
      <div className={`relative shrink-0 ${size === "sm" ? "size-4" : "size-5"}`}>
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          aria-label={ariaLabel}
          aria-checked={indeterminate ? "mixed" : checked}
          aria-readonly={readOnly || undefined}
          className={`${size === "sm" ? "block size-4 rounded" : "h-5 w-5 rounded-md"} ${readOnly ? "cursor-default" : "cursor-pointer"} appearance-none border border-gray-300 checked:border-transparent checked:bg-brand-500 disabled:cursor-default disabled:border-gray-300 disabled:bg-gray-200 disabled:checked:bg-gray-300 ${className}`}
          checked={checked}
          onChange={(e) => {
            if (!readOnly) onChange(e.target.checked);
          }}
          onClick={readOnly ? (event) => event.preventDefault() : undefined}
          disabled={disabled}
        />
        {indeterminate ? (
          <Minus
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-brand-500 ${size === "sm" ? "size-3" : "size-3.5"}`}
          />
        ) : (
          checked && (
            <svg
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform"
              xmlns="http://www.w3.org/2000/svg"
              width={size === "sm" ? 12 : 14}
              height={size === "sm" ? 12 : 14}
              viewBox="0 0 14 14"
              fill="none"
            >
              <path
                d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
                stroke={disabled ? "#E4E7EC" : "white"}
                strokeWidth="1.94437"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )
        )}
      </div>
      {label && <span className={labelClassName}>{label}</span>}
    </label>
  );
};

export default Checkbox;
