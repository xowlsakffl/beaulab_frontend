"use client";

import React from "react";
import { ChevronDown } from "../../../icons";
import { Button } from "../../ui/button/Button";
import { Card } from "../../ui/card/Card";
import Checkbox from "../input/Checkbox";
import { compactFilterDropdownStyles } from "./filterDropdownStyles";

export type CheckboxFilterOption = {
  value: string;
  label: string;
};

type CheckboxFilterDropdownProps = {
  label: string;
  selectedValues: string[];
  options: CheckboxFilterOption[];
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleValue: (value: string) => void;
  onToggleAll: () => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  emptyLabel?: string;
  allLabel?: string;
  allSelectedText?: string;
  selectedText?: (count: number) => string;
  selectionDisplay?: "labels" | "count";
  hideLabel?: boolean;
  density?: "default" | "compact";
};

const filterFieldLabelClass = "mb-1 text-xs font-medium text-gray-500";
const filterTriggerClass =
  "flex h-11 w-full min-w-0 items-center justify-between rounded-lg border border-gray-300 px-4 text-sm text-gray-700";

export function CheckboxFilterDropdown({
  label,
  selectedValues,
  options,
  isOpen,
  onToggleOpen,
  onToggleValue,
  onToggleAll,
  containerRef,
  emptyLabel = "전체",
  allLabel = "전체",
  allSelectedText = "전체",
  selectedText,
  selectionDisplay = "labels",
  hideLabel = false,
  density = "compact",
}: CheckboxFilterDropdownProps) {
  const panelId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const selectedCount = selectedValues.length;
  const compact = density === "compact";
  const optionClassName = compact ? compactFilterDropdownStyles.option : "px-1 py-1 text-sm";
  const checkboxProps = compact
    ? { size: "sm" as const, labelClassName: compactFilterDropdownStyles.checkboxLabel }
    : {};
  const selectedValueSet = React.useMemo(() => new Set(selectedValues), [selectedValues]);
  const selectedLabels = React.useMemo(
    () => options.filter((option) => selectedValueSet.has(option.value)).map((option) => option.label),
    [options, selectedValueSet],
  );
  const isAllSelected = options.length > 0 && selectedLabels.length === options.length;
  const resolvedSelectedText = React.useMemo(() => {
    if (isAllSelected) return allSelectedText;
    if (selectionDisplay === "count") return selectedText?.(selectedCount) ?? `${selectedCount}개 선택`;
    if (selectedLabels.length > 0) return selectedLabels.join(", ");
    if (selectedText) return selectedText(selectedCount);

    return `${selectedCount}개 선택`;
  }, [allSelectedText, isAllSelected, selectedCount, selectedLabels, selectedText, selectionDisplay]);

  return (
    <div
      className="w-full min-w-0"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.preventDefault();
        event.stopPropagation();
        onToggleOpen();
        triggerRef.current?.focus();
      }}
    >
      {!hideLabel ? <p className={filterFieldLabelClass}>{label}</p> : null}
      <div ref={containerRef} className="relative">
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size={compact ? "filter" : "default"}
          onClick={onToggleOpen}
          title={selectionDisplay === "count" && selectedLabels.length > 0 ? selectedLabels.join(", ") : undefined}
          aria-expanded={isOpen}
          aria-label={`${label}: ${selectedCount > 0 ? resolvedSelectedText : emptyLabel}`}
          aria-controls={isOpen ? panelId : undefined}
          className={`${compact ? compactFilterDropdownStyles.trigger : filterTriggerClass} ${selectionDisplay === "count" && selectedCount > 0 && !isAllSelected ? "border-brand-200 bg-brand-25 text-brand-700" : ""}`}
        >
          <span className="min-w-0 flex-1 truncate text-left">
            {selectedCount > 0 ? resolvedSelectedText : emptyLabel}
          </span>
          <ChevronDown className={compact ? compactFilterDropdownStyles.chevron : "size-4"} />
        </Button>

        {isOpen ? (
          <Card
            id={panelId}
            className={
              compact
                ? compactFilterDropdownStyles.panel
                : "absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-lg p-2 shadow-lg"
            }
          >
            <div className={optionClassName}>
              <Checkbox {...checkboxProps} label={allLabel} checked={isAllSelected} onChange={onToggleAll} />
            </div>
            {options.map((option) => (
              <div key={option.value} className={optionClassName}>
                <Checkbox
                  {...checkboxProps}
                  label={option.label}
                  checked={selectedValues.includes(option.value)}
                  onChange={() => onToggleValue(option.value)}
                />
              </div>
            ))}
          </Card>
        ) : null}
      </div>
    </div>
  );
}

export default CheckboxFilterDropdown;
