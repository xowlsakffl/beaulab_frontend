"use client";

import React from "react";
import { ChevronDown } from "../../../icons";
import { Button } from "../../ui/button/Button";
import { Card } from "../../ui/card/Card";
import Checkbox from "../input/Checkbox";
import type { CheckboxFilterOption } from "./CheckboxFilterDropdown";
import { compactFilterDropdownStyles } from "./filterDropdownStyles";

type SingleCheckboxFilterDropdownProps = {
  label: string;
  value: string;
  options: readonly CheckboxFilterOption[];
  onChange: (value: string) => void;
  emptyLabel?: string;
  allLabel?: string;
  hideLabel?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
};

const filterFieldLabelClass = "mb-1 text-xs font-medium text-gray-500";

export function SingleCheckboxFilterDropdown({
  label,
  value,
  options,
  onChange,
  emptyLabel = "전체",
  allLabel = "전체",
  hideLabel = false,
  disabled = false,
  className,
  triggerClassName,
}: SingleCheckboxFilterDropdownProps) {
  const panelId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const selectedLabel = React.useMemo(
    () => options.find((option) => option.value === value)?.label ?? emptyLabel,
    [emptyLabel, options, value],
  );

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const handleChange = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div
      className={["w-full min-w-0", className].filter(Boolean).join(" ")}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }}
    >
      {!hideLabel ? <p className={filterFieldLabelClass}>{label}</p> : null}
      <div ref={containerRef} className="relative">
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size="filter"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-label={`${label}: ${selectedLabel}`}
          aria-controls={isOpen ? panelId : undefined}
          onClick={() => setIsOpen((current) => !current)}
          className={[
            compactFilterDropdownStyles.trigger,
            disabled ? "cursor-not-allowed opacity-60" : "",
            triggerClassName,
            "h-8",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className="min-w-0 flex-1 truncate text-left">{selectedLabel}</span>
          <ChevronDown className={compactFilterDropdownStyles.chevron} />
        </Button>

        {isOpen ? (
          <Card id={panelId} className={compactFilterDropdownStyles.panel}>
            <div className={compactFilterDropdownStyles.option}>
              <Checkbox
                size="sm"
                labelClassName={compactFilterDropdownStyles.checkboxLabel}
                label={allLabel}
                checked={!value}
                onChange={() => handleChange("")}
              />
            </div>
            {options
              .filter((option) => option.value !== "")
              .map((option) => (
                <div key={option.value} className={compactFilterDropdownStyles.option}>
                  <Checkbox
                    size="sm"
                    labelClassName={compactFilterDropdownStyles.checkboxLabel}
                    label={option.label}
                    checked={value === option.value}
                    onChange={() => handleChange(option.value)}
                  />
                </div>
              ))}
          </Card>
        ) : null}
      </div>
    </div>
  );
}

export default SingleCheckboxFilterDropdown;
