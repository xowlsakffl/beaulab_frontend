import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { Button, CheckboxFilterDropdown, SquarePlus } from "@beaulab/ui-admin";

import { HASHTAG_STATUS_OPTIONS, type Filters } from "@/lib/hashtag/list";

type HashtagsFilterPanelProps = {
  searchInput: string;
  draftFilters: Filters;
  isStatusDropdownOpen: boolean;
  statusDropdownRef: React.RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onOpenCreate: () => void;
  onToggleStatusDropdown: () => void;
  onToggleStatus: (value: string) => void;
  onToggleAllStatus: () => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
};

export function HashtagsFilterPanel({
  searchInput,
  draftFilters,
  isStatusDropdownOpen,
  statusDropdownRef,
  onSearchChange,
  onOpenCreate,
  onToggleStatusDropdown,
  onToggleStatus,
  onToggleAllStatus,
  onApplyFilters,
  onResetFilters,
}: HashtagsFilterPanelProps) {
  const inlineLabelClass = "staff-filter-inline-label";

  return (
    <ListFilterPanel>
      <div className="space-y-3">
        <div className="staff-list-filter-layout">
          <div role="group" aria-label="목록 필터" className="staff-list-filter-fields">
            <div className="staff-filter-row w-[200px] max-w-full">
              <span className={inlineLabelClass}>운영 상태</span>
              <div className="min-w-0 flex-1">
                <CheckboxFilterDropdown
                  label="운영 상태"
                  hideLabel
                  containerRef={statusDropdownRef}
                  selectedValues={draftFilters.statuses}
                  options={HASHTAG_STATUS_OPTIONS}
                  isOpen={isStatusDropdownOpen}
                  onToggleOpen={onToggleStatusDropdown}
                  onToggleValue={onToggleStatus}
                  onToggleAll={onToggleAllStatus}
                  selectionDisplay="count"
                />
              </div>
            </div>
          </div>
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
                  placeholder="해시태그명 검색"
                  className="bg-white"
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <ListSearchButton
                type="button"
                variant="brand"
                onClick={onApplyFilters}
                size="filter"
                className="shrink-0"
              />
              <ListResetButton
                type="button"
                variant="brandOutline"
                size="filter"
                onClick={onResetFilters}
                className="shrink-0"
              />
              <Button type="button" variant="brand" size="filter" onClick={onOpenCreate}>
                <SquarePlus className="size-5" />
                <span>해시태그 등록</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
