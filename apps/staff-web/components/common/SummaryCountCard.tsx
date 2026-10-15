"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { Card, ChartNoAxesColumnIncreasing, type LucideIcon } from "@beaulab/ui-admin";

type SummaryCountCardLayout = "horizontal" | "center" | "board";

type SummaryCountCardProps = {
  label: string;
  value: number | string;
  unit?: string;
  icon?: LucideIcon;
  layout?: SummaryCountCardLayout;
  className?: string;
  labelClassName?: string;
  loading?: boolean;
  description?: ReactNode;
  pressed?: boolean;
  onClick?: () => void;
};

function formatSummaryValue(value: number | string) {
  return typeof value === "number" ? value.toLocaleString() : value;
}

export function SummaryCountCard({
  label,
  value,
  unit,
  icon: Icon = ChartNoAxesColumnIncreasing,
  layout = "horizontal",
  className,
  labelClassName,
  loading = false,
  description,
  pressed,
  onClick,
}: SummaryCountCardProps) {
  const displayValue = formatSummaryValue(value);
  const summaryLabelClassName =
    labelClassName ?? (layout === "center" ? "text-sm font-medium text-gray-700" : "text-sm font-medium text-gray-600");

  if (layout === "board") {
    const content = (
      <>
        <span className="flex items-center gap-2 text-[13px] font-medium text-gray-500">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-brand-500" strokeWidth={1.8} />
          <span className="min-w-0 break-words">{label}</span>
        </span>
        <span className="flex items-baseline gap-1.5 pl-6">
          {loading ? (
            <span className="h-6 w-12 animate-pulse rounded bg-gray-100" />
          ) : (
            <strong
              className={`text-[22px] leading-6 font-semibold tabular-nums ${pressed ? "text-brand-600" : "text-gray-900"}`}
            >
              {displayValue}
            </strong>
          )}
          {unit ? <span className="text-xs font-normal text-gray-400">{unit}</span> : null}
        </span>
        {description ? <span className="pl-6 text-xs leading-5 text-gray-500">{description}</span> : null}
      </>
    );
    const boardClassName = `flex min-h-24 w-full min-w-0 flex-col justify-center gap-2 px-6 py-4 text-left ${pressed ? "bg-brand-50" : "bg-white"}`;
    return onClick ? (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={pressed}
        className={`${boardClassName} transition-colors ${pressed ? "hover:bg-brand-50" : "hover:bg-gray-50"} focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none focus-visible:ring-inset`}
      >
        {content}
      </button>
    ) : (
      <div className={boardClassName}>{content}</div>
    );
  }

  if (layout === "center") {
    const centerClassName = onClick
      ? `w-full min-w-0 rounded-lg border px-2 py-3 text-center transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none ${
          pressed
            ? "border-brand-300 bg-brand-50"
            : "border-gray-200 bg-gray-50/50 hover:border-brand-300 hover:bg-brand-50"
        }`
      : "w-full min-w-0 rounded-lg border border-gray-200 bg-gray-50/50 px-2 py-3 text-center";

    if (onClick) {
      return (
        <button type="button" onClick={onClick} aria-pressed={pressed} className={centerClassName}>
          <p className={summaryLabelClassName}>{label}</p>
          <p className="mt-2 text-base font-semibold break-words text-gray-900 tabular-nums">
            {displayValue}
            {unit}
          </p>
        </button>
      );
    }

    return (
      <div className={centerClassName}>
        <p className={summaryLabelClassName}>{label}</p>
        <p className="mt-2 text-base font-semibold break-words text-gray-900 tabular-nums">
          {displayValue}
          {unit}
        </p>
      </div>
    );
  }

  const horizontalClassName = className ?? "min-h-20 px-4 py-3";
  const horizontalContent = (
    <div className="flex w-full min-w-0 items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${summaryLabelClassName}`} title={label}>
          {label}
        </span>
        <span className="mt-1 flex min-h-6 items-end gap-1.5">
          {loading ? (
            <span className="h-6 w-12 animate-pulse rounded bg-gray-100" />
          ) : (
            <>
              <strong className="text-xl leading-none font-semibold text-gray-900">{displayValue}</strong>
              {unit ? <span className="pb-0.5 text-xs font-medium text-gray-500">{unit}</span> : null}
            </>
          )}
        </span>
      </span>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={pressed}
        className={`flex w-full items-center rounded-lg border text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 focus-visible:outline-none ${
          pressed
            ? "border-brand-300 bg-brand-50"
            : "border-gray-200 bg-white hover:border-brand-300 hover:bg-brand-50/30"
        } ${horizontalClassName}`}
      >
        {horizontalContent}
      </button>
    );
  }

  return (
    <Card className={`flex items-center rounded-lg border border-gray-200 bg-white ${horizontalClassName}`}>
      {horizontalContent}
    </Card>
  );
}

export function SummaryCardsGrid({
  className,
  variant = "cards",
  ...props
}: HTMLAttributes<HTMLElement> & { variant?: "cards" | "board" }) {
  return (
    <section
      className={`grid min-w-0 ${variant === "board" ? "gap-px overflow-hidden rounded-t-lg border-b border-gray-200 bg-gray-200" : "gap-3"} ${className ?? ""}`}
      {...props}
    />
  );
}
