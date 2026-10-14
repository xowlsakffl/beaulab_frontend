import { Spinner } from "@beaulab/ui-admin";
import { FilterTabs } from "@/components/common/FilterTabs";

import type { HospitalChatbotQnaTreeItem } from "@/lib/hospital-chatbot/qna";

type Props = {
  items: HospitalChatbotQnaTreeItem[];
  selectedId: number | null;
  loading: boolean;
  error: string | null;
  onSelect: (id: number | null) => void;
  onRetry: () => void;
};

export function HospitalChatbotQnaRootFilter({ items, selectedId, loading, error, onSelect, onRetry }: Props) {
  const options = [
    { value: "all", label: "전체" },
    ...items.filter((item) => item.parent_id == null).map((item) => ({ value: String(item.id), label: item.question })),
  ];
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <FilterTabs
        ariaLabel="Q&A 대분류"
        busy={loading}
        items={options}
        value={selectedId === null ? "all" : String(selectedId)}
        onValueChange={(value) => onSelect(value === "all" ? null : Number(value))}
      />
      {loading && <Spinner className="size-4 text-brand-500" label="대분류 불러오는 중" />}
      {error && (
        <span role="alert" className="text-sm text-error-600">
          {error}{" "}
          <button type="button" onClick={onRetry} className="underline">
            다시 시도
          </button>
        </span>
      )}
    </div>
  );
}
