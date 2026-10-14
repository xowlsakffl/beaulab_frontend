import React, { FC, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export interface LabelProps {
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export const Label: FC<LabelProps> = ({ htmlFor, children, className }) => {
  return (
    <label
      data-slot="form-label"
      htmlFor={htmlFor}
      className={twMerge(
        // Default classes that apply by default
        "mb-1.5 block text-sm font-medium text-gray-700",

        // User-defined className that can override the default margin
        className,
      )}
    >
      {children}
    </label>
  );
};

export default Label;
