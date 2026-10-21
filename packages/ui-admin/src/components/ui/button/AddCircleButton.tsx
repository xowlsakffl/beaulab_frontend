"use client";

import type { ComponentProps } from "react";
import { Button } from "./Button";
import { Minus, Plus } from "../../../icons";

type AddCircleButtonProps = Omit<ComponentProps<typeof Button>, "children" | "variant" | "size"> & {
  label: string;
  fullWidth?: boolean;
  compact?: boolean;
  expanded?: boolean;
};

const circleClassName = "size-5 shrink-0 rounded-full border border-gray-300 bg-white text-[#FA2875]";

export function AddCircleIcon({ expanded = false }: { expanded?: boolean }) {
  const Icon = expanded ? Minus : Plus;
  return (
    <span aria-hidden="true" className={`inline-flex items-center justify-center ${circleClassName}`}>
      <Icon className="size-3.5" strokeWidth={2.25} />
    </span>
  );
}

export function AddCircleButton({
  label,
  fullWidth = false,
  compact = true,
  expanded,
  className = "",
  ...props
}: AddCircleButtonProps) {
  const Icon = expanded ? Minus : Plus;
  return (
    <Button
      type="button"
      variant="ghost"
      size={fullWidth ? "default" : "icon"}
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      className={[
        "p-0 shadow-none",
        fullWidth
          ? `${compact ? "h-8" : "h-11"} w-full rounded-md border border-gray-200 bg-gray-50 hover:bg-brand-50`
          : `${circleClassName} hover:border-gray-300 hover:bg-white hover:text-[#FA2875]`,
        className,
      ].join(" ")}
      {...props}
    >
      {fullWidth ? <AddCircleIcon expanded={expanded} /> : <Icon className="size-3.5" strokeWidth={2.25} />}
    </Button>
  );
}
