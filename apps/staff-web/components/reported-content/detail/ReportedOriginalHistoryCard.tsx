"use client";

import type { DataTableMeta } from "@beaulab/ui-admin";
import type { OperationHistoryLike } from "@/components/common/OperationHistoryDisplay";
import { OperationHistoryCard } from "@/components/common/OperationHistoryCard";

type ReportedOriginalHistoryItem = OperationHistoryLike & {
  id?: number | string | null;
  actor_label?: string | null;
};

type ReportedOriginalHistoryCardProps<THistory extends ReportedOriginalHistoryItem> = {
  histories: THistory[];
  meta: DataTableMeta | null;
  refreshing: boolean;
  formatDate: (history: THistory) => string;
  onGoPage: (page: number) => void;
};

export function ReportedOriginalHistoryCard<THistory extends ReportedOriginalHistoryItem>({
  histories,
  meta,
  refreshing,
  formatDate,
  onGoPage,
}: ReportedOriginalHistoryCardProps<THistory>) {
  return (
    <OperationHistoryCard
      histories={histories.map((history, index) => ({
        ...history,
        id: Number(history.id) || -(index + 1),
        created_at: formatDate(history),
      }))}
      meta={meta}
      loading={refreshing}
      onPageChange={onGoPage}
      formatDateTime={(value) => value || "-"}
    />
  );
}
