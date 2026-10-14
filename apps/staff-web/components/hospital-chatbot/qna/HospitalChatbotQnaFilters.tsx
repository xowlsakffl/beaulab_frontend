import { ListFilterPanel, ListSearchInput, ListSearchButton, ListResetButton } from "@/components/common/ListBoard";
import React from "react";
import { Button, CheckboxFilterDropdown, SquarePlus } from "@beaulab/ui-admin";

import { HOSPITAL_CHATBOT_QNA_STATUSES } from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaFiltersProps = {
  searchInput: string;
  statusInput: string;
  onSearchInputChange: (value: string) => void;
  onStatusInputChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
  onCreate?: () => void;
};

export function HospitalChatbotQnaFilters({
  searchInput,
  statusInput,
  onSearchInputChange,
  onStatusInputChange,
  onApply,
  onReset,
  onCreate,
}: HospitalChatbotQnaFiltersProps) {
  const [statusOpen, setStatusOpen] = React.useState(false);
  const statusRef = React.useRef<HTMLDivElement>(null);
  const selected = statusInput.split(",").filter(Boolean);
  React.useEffect(() => {
    if (!statusOpen) return;
    const close = (event: PointerEvent) => {
      if (!statusRef.current?.contains(event.target as Node)) setStatusOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStatusOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [statusOpen]);
  return (
    <ListFilterPanel>
      <div className="staff-list-filter-layout" style={{ "--list-search-width": "520px" } as React.CSSProperties}>
        <div role="group" aria-label="목록 필터" className="staff-list-filter-fields staff-list-filter-fields-compact">
          <div className="staff-filter-row">
            <span className="staff-filter-inline-label">노출 상태</span>
            <div className="min-w-0 flex-1">
              <CheckboxFilterDropdown
                label="노출 상태"
                hideLabel
                containerRef={statusRef}
                selectedValues={selected}
                options={[...HOSPITAL_CHATBOT_QNA_STATUSES]}
                isOpen={statusOpen}
                onToggleOpen={() => setStatusOpen((open) => !open)}
                onToggleValue={(value) =>
                  onStatusInputChange(
                    (selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]).join(
                      ",",
                    ),
                  )
                }
                onToggleAll={() => onStatusInputChange(selected.length === 2 ? "" : "ACTIVE,INACTIVE")}
                selectionDisplay="count"
              />
            </div>
          </div>
        </div>
        <div className="staff-list-filter-search">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label className="sr-only" htmlFor="chatbot-qna-search">
              검색
            </label>
            <div className="min-w-0 flex-1">
              <ListSearchInput
                id="chatbot-qna-search"
                value={searchInput}
                maxLength={100}
                placeholder="ID, 질문 / 버튼명, 답변 검색"
                onChange={(event) => onSearchInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    onApply();
                  }
                }}
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <ListSearchButton type="button" variant="brand" size="filter" onClick={onApply} />
            <ListResetButton type="button" variant="brandOutline" size="filter" onClick={onReset} />
            {onCreate && (
              <Button type="button" variant="brand" size="filter" onClick={onCreate}>
                <SquarePlus className="size-5" />
                Q&A 등록
              </Button>
            )}
          </div>
        </div>
      </div>
    </ListFilterPanel>
  );
}
