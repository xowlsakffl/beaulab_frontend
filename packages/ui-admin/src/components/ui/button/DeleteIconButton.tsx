"use client";

import { Trash2 } from "../../../icons";
import { cn } from "../../../lib/utils";
import { Button, type ButtonProps } from "./Button";

type DeleteIconButtonProps = Omit<ButtonProps, "children" | "variant" | "size" | "asChild">;

export function DeleteIconButton({
  className,
  title = "삭제",
  "aria-label": ariaLabel,
  ...props
}: DeleteIconButtonProps) {
  return (
    <Button
      {...props}
      type={props.type ?? "button"}
      variant="ghost"
      size="icon"
      title={title}
      aria-label={ariaLabel ?? title}
      className={cn(
        "size-8 shrink-0 bg-transparent p-0 text-gray-500 shadow-none hover:bg-transparent hover:text-error-600 focus-visible:text-error-600",
        className,
      )}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
