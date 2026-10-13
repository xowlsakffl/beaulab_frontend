"use client";

import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";

type HospitalWalletsFilterPanelProps = {
  searchInput: string;
  onSearchChange: (value: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HospitalWalletsFilterPanel({
  searchInput,
  onSearchChange,
  onApplyFilters,
  onResetFilters,
}: HospitalWalletsFilterPanelProps) {
  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout">
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields"></div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="sr-only">검색</span>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                value={searchInput}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    onApplyFilters();
                  }
                }}
                placeholder="HID 또는 병의원명을 입력해 주세요."
                className="bg-white"
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <ListSearchButton
              type="button"
              variant="brand"
              size="filter"
              onClick={onApplyFilters}
              className="shrink-0"
            />
            <ListResetButton
              type="button"
              variant="brandOutline"
              size="filter"
              onClick={onResetFilters}
              className="shrink-0"
            />
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
