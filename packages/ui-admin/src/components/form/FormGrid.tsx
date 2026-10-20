import type { ComponentPropsWithoutRef } from "react";

export type FormFieldWidth = "full" | "half" | "quarter";

const spans: Record<FormFieldWidth, string> = {
  full: "col-span-4",
  half: "col-span-2",
  quarter: "col-span-1",
};

export function FormGrid({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={`grid grid-cols-4 gap-x-6 gap-y-8 ${className}`} {...props} />;
}

export function FormGridItem({
  width = "full",
  className = "",
  ...props
}: ComponentPropsWithoutRef<"div"> & { width?: FormFieldWidth }) {
  return <div className={`min-w-0 ${spans[width]} ${className}`} {...props} />;
}
