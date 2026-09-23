import { Button, Card, InputField, Select, SquarePlus } from "@beaulab/ui-admin";

import { HOSPITAL_CHATBOT_QNA_STATUSES } from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaFiltersProps = {
  searchInput: string;
  categoryInput: string;
  statusInput: string;
  onSearchInputChange: (value: string) => void;
  onCategoryInputChange: (value: string) => void;
  onStatusInputChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
  onCreate: () => void;
};

export function HospitalChatbotQnaFilters({
  searchInput,
  categoryInput,
  statusInput,
  onSearchInputChange,
  onCategoryInputChange,
  onStatusInputChange,
  onApply,
  onReset,
  onCreate,
}: HospitalChatbotQnaFiltersProps) {
  return (
    <Card className="min-w-0 rounded-xl p-3">
      <div className="grid min-w-0 gap-3 xl:grid-cols-[1fr_240px_180px_auto] xl:items-end">
        <div>
          <label className="mb-1.5 block staff-filter-inline-label" htmlFor="chatbot-qna-search">
            질문·답변 검색
          </label>
          <InputField
            id="chatbot-qna-search"
            value={searchInput}
            maxLength={100}
            placeholder="질문 또는 답변 검색"
            onChange={(event) => onSearchInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onApply();
              }
            }}
          />
        </div>
        <div>
          <label className="mb-1.5 block staff-filter-inline-label" htmlFor="chatbot-qna-category">
            분류
          </label>
          <InputField
            id="chatbot-qna-category"
            value={categoryInput}
            maxLength={100}
            placeholder="예: 병원회원"
            onChange={(event) => onCategoryInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onApply();
              }
            }}
          />
        </div>
        <div>
          <label className="mb-1.5 block staff-filter-inline-label" htmlFor="chatbot-qna-status">
            노출 상태
          </label>
          <Select
            id="chatbot-qna-status"
            value={statusInput}
            placeholder="전체"
            options={[...HOSPITAL_CHATBOT_QNA_STATUSES]}
            onChange={onStatusInputChange}
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="brand" size="filter" onClick={onApply}>
            검색
          </Button>
          <Button type="button" variant="brandOutline" size="filter" onClick={onReset}>
            초기화
          </Button>
          <Button type="button" variant="brand" size="filter" onClick={onCreate}>
            <SquarePlus className="size-5" />
            Q&A 등록
          </Button>
        </div>
      </div>
    </Card>
  );
}
