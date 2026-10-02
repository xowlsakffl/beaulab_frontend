import { CategoryBadgeList, Spinner } from "@beaulab/ui-admin";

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
  const options = [{ id: null, question: "전체" }, ...items.filter((item) => item.parent_id == null)];
  return (
    <div
      role="group"
      aria-label="Q&A 대분류"
      aria-busy={loading}
      className="flex min-w-0 flex-wrap items-center gap-1.5"
    >
      {options.map((item) => (
        <button
          key={item.id ?? "all"}
          type="button"
          aria-pressed={selectedId === item.id}
          className="max-w-full rounded-full outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-brand-300"
          onClick={() => onSelect(item.id)}
        >
          <CategoryBadgeList values={[item.question]} primaryValues={selectedId === item.id ? [item.question] : []} />
        </button>
      ))}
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
