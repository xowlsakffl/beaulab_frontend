import React from "react";

export type BadgeVariant = "light" | "solid";
export type BadgeSize = "sm" | "md";
export type BadgeColor =
  | "primary"
  | "success"
  | "error"
  | "warning"
  | "pink"
  | "info"
  | "light"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "gray";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  color?: BadgeColor;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  children: React.ReactNode;
}

export interface StatusValueBadgeProps extends Omit<BadgeProps, "children"> {
  label?: React.ReactNode;
  empty?: React.ReactNode;
}

const sizeStyles: Record<BadgeSize, string> = {
  sm: "text-theme-xs",
  md: "text-sm",
};

const variantStyles: Record<BadgeVariant, Record<BadgeColor, string>> = {
  light: {
    primary: "bg-[#FCEDF4] text-[#A63B6A] ring-[#F4D5E4]",
    success: "bg-[#EDF7F2] text-[#247454] ring-[#D2EBDD]",
    error: "bg-[#FDF0EE] text-[#B3443B] ring-[#F4D5D0]",
    warning: "bg-[#FFF7E8] text-[#996315] ring-[#F1E1B9]",
    pink: "bg-[#FBEFF5] text-[#A93C70] ring-[#F0D5E3]",
    info: "bg-[#ECF4FC] text-[#356CAB] ring-[#D0E1F2]",
    light: "bg-[#F3F4F6] text-[#596273] ring-[#E2E5EA]",
    red: "bg-[#FCEDEC] text-[#AE3939] ring-[#EED0CE]",
    orange: "bg-[#FFF3E8] text-[#A65B25] ring-[#F2DDCA]",
    yellow: "bg-[#FCF7E7] text-[#886916] ring-[#ECE0B6]",
    green: "bg-[#EFF6EC] text-[#447537] ring-[#D8E8D1]",
    blue: "bg-[#EEF2FD] text-[#405FB1] ring-[#D7DFF5]",
    purple: "bg-[#F3EFFB] text-[#7454A1] ring-[#E3D9F2]",
    gray: "bg-[#EFF1F4] text-[#545D6B] ring-[#DDE1E7]",
  },
  solid: {
    primary: "bg-[#A63B6A] text-white",
    success: "bg-[#247454] text-white",
    error: "bg-[#B3443B] text-white",
    warning: "bg-[#996315] text-white",
    pink: "bg-[#A93C70] text-white",
    info: "bg-[#356CAB] text-white",
    light: "bg-[#596273] text-white",
    red: "bg-[#AE3939] text-white",
    orange: "bg-[#A65B25] text-white",
    yellow: "bg-[#886916] text-white",
    green: "bg-[#447537] text-white",
    blue: "bg-[#405FB1] text-white",
    purple: "bg-[#7454A1] text-white",
    gray: "bg-[#545D6B] text-white",
  },
};

export function getBadgeColorClassName(color: BadgeColor, variant: BadgeVariant = "light") {
  return variantStyles[variant][color];
}

const Badge: React.FC<BadgeProps> = ({
  variant = "light",
  color = "primary",
  size = "md",
  startIcon,
  endIcon,
  children,
  className,
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium";
  const composedClassName = [
    baseStyles,
    sizeStyles[size],
    variant === "light" ? "ring-1 ring-inset" : undefined,
    variantStyles[variant][color],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={composedClassName} {...props}>
      {startIcon ? <span className="mr-1">{startIcon}</span> : null}
      {children}
      {endIcon ? <span className="ml-1">{endIcon}</span> : null}
    </span>
  );
};

const StatusValueBadge: React.FC<StatusValueBadgeProps> = ({
  label,
  color = "light",
  size = "sm",
  variant = "light",
  empty = <span className="text-sm text-gray-400">-</span>,
  ...props
}) => {
  if (label == null || (typeof label === "string" && (!label.trim() || label.trim() === "-"))) {
    return <>{empty}</>;
  }

  return (
    <Badge size={size} color={color} variant={variant} {...props}>
      {label}
    </Badge>
  );
};

export { Badge, StatusValueBadge };
export default Badge;
