import { reportStatusBadgeLabel } from "@/lib/common/report-status";

export type ReportedContentTargetType =
  | "talk"
  | "talk_comment"
  | "hospital_review"
  | "hospital_review_comment"
  | "hospital_evaluation"
  | "chat_message"
  | "hospital_video";

export type ReportedContentDetailAuthor = {
  id?: number | null;
  name?: string | null;
  nickname?: string | null;
  email?: string | null;
  phone?: string | null;
  warning_count?: number | null;
  created_at?: string | null;
};

export type ReportedContentDetailReportState = {
  status?: string | null;
  label?: string | null;
  report_count?: number | null;
  warning_status?: string | null;
  warning_label?: string | null;
  warning?: boolean | null;
  warning_ignored?: boolean | null;
  warning_processed_at?: string | null;
  latest_report?: ReportedContentDetailReportItem | null;
};

export type ReportedContentDetailReportItem = {
  id?: number | null;
  reason?: string | null;
  reason_label?: string | null;
  reason_text?: string | null;
  reporter_ip?: string | null;
  items?: ReportedContentDetailReportSubItem[] | null;
  created_at?: string | null;
  reporter?: {
    id?: number | null;
    name?: string | null;
    nickname?: string | null;
    email?: string | null;
    phone?: string | null;
    warning_count?: number | null;
    created_at?: string | null;
  } | null;
};

export type ReportedContentDetailReportSubItem = {
  id?: number | null;
  target_type?: string | null;
  target_id?: number | null;
  target_author_id?: number | null;
  content_snapshot?: string | null;
  target?: ReportedChatMessageDetailTarget | null;
  created_at?: string | null;
};

export type ReportedChatMessageAttachment = {
  id?: number | null;
  collection?: string | null;
  disk?: string | null;
  path?: string | null;
  url?: string | null;
  mime_type?: string | null;
  size?: number | null;
  width?: number | null;
  height?: number | null;
  sort_order?: number | null;
  metadata?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

export type ReportedContentOperationHistory = {
  id?: number | null;
  actor_label?: string | null;
  action?: string | null;
  field?: string | null;
  before_value?: unknown;
  after_value?: unknown;
  reason?: string | null;
  metadata?: Record<string, unknown> | null;
  changes?:
    | {
        field_key?: string | null;
        field_label?: string | null;
        before_value?: unknown;
        after_value?: unknown;
        before_display?: string | null;
        after_display?: string | null;
      }[]
    | null;
  created_at?: string | null;
};

export function formatReportedChatOperationHistory(
  history: ReportedContentOperationHistory,
): ReportedContentOperationHistory {
  let changes = history.changes ?? [];

  if (changes.length === 0) {
    const before = history.metadata?.report_status_before;
    const after = history.metadata?.report_status_after;
    if (typeof before === "string" && typeof after === "string" && before && after && before !== after) {
      changes = [{ field_key: "report_status", before_value: before, after_value: after }];
    } else if (history.field === "report_status") {
      changes = [{ field_key: "report_status", before_value: history.before_value, after_value: history.after_value }];
    } else {
      return history;
    }
  }

  return {
    ...history,
    changes: changes.map((change) =>
      (change.field_key ?? history.field) === "report_status"
        ? {
            ...change,
            field_key: "report_status",
            field_label: "조치유형",
            before_display: reportedChatActionLabel(change.before_value, change.before_display),
            after_display: reportedChatActionLabel(change.after_value, change.after_display),
          }
        : change,
    ),
  };
}

function reportedChatActionLabel(value: unknown, fallback?: string | null) {
  const status = typeof value === "string" ? value.trim() : "";
  if (status === "ADMIN_HIDDEN") return "신고";
  if (status === "NORMAL_VISIBLE" || status === "REEXPOSED") return "무시";
  return reportStatusBadgeLabel(status, fallback?.trim() || status || "-");
}

export type ReportedChatMessageDetailTarget = {
  id?: number | null;
  chat_id?: number | null;
  created_at?: string | null;
  last_message_at?: string | null;
  author_ip?: string | null;
  sender?: {
    id?: number | null;
    name?: string | null;
    nickname?: string | null;
    email?: string | null;
  } | null;
  body?: string | null;
  body_preview?: string | null;
  message_type?: string | null;
  attachments?: ReportedChatMessageAttachment[] | null;
};

export type ReportedContentDetailResponse = {
  target_type?: ReportedContentTargetType | null;
  target_id?: number | null;
  target?: unknown;
  author?: ReportedContentDetailAuthor | null;
  report?: ReportedContentDetailReportState | null;
  operation_histories?: ReportedContentOperationHistory[] | null;
};

export type ReportedContentReportsMeta = {
  total?: number | null;
  current_page?: number | null;
  per_page?: number | null;
  last_page?: number | null;
};

export type ReportedContentReportsBlock = {
  items: ReportedContentDetailReportItem[];
  meta: ReportedContentReportsMeta | null;
  page: number;
};

export type ReportedContentStatusUpdatePayload = {
  target_type: ReportedContentTargetType;
  target_id: number;
  report_status: "ADMIN_HIDDEN" | "NORMAL_VISIBLE";
  process_reason?: string;
};

export type ReportedContentWarningStatusUpdatePayload = {
  target_type: ReportedContentTargetType;
  target_id: number;
  warning_status: "WARNED" | "IGNORED";
};

export type ReportedContentProcessPayload = {
  target_type: ReportedContentTargetType;
  target_id: number;
  report_status: "ADMIN_HIDDEN" | "NORMAL_VISIBLE";
  process_reason?: string;
  warning_status?: "WARNED" | "IGNORED";
};

export function formatReportedContentDetailDate(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("ko-KR", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatReportedContentDetailDateTime(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("ko-KR", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatReportedContentAuthorName(author?: ReportedContentDetailAuthor | null) {
  return author?.nickname?.trim() || author?.name?.trim() || author?.email?.trim() || "-";
}

export function formatReportedContentReporterName(item: ReportedContentDetailReportItem) {
  return item.reporter?.nickname?.trim() || item.reporter?.name?.trim() || item.reporter?.email?.trim() || "-";
}

export function formatReportedContentReason(item: ReportedContentDetailReportItem) {
  const label = item.reason_label?.trim() || item.reason?.trim() || "-";
  const text = item.reason_text?.trim();

  return text ? `${label} - ${text}` : label;
}
