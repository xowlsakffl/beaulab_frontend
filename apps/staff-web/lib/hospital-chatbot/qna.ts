import { cycleTableSort } from "@/lib/common/sort";

export const HOSPITAL_CHATBOT_QNA_STATUSES = [
  { value: "ACTIVE", label: "노출" },
  { value: "INACTIVE", label: "미노출" },
] as const;

export type HospitalChatbotQnaStatus = (typeof HOSPITAL_CHATBOT_QNA_STATUSES)[number]["value"];

export type HospitalChatbotQnaApiItem = {
  id: number;
  category: string;
  question: string;
  answer: string;
  status: HospitalChatbotQnaStatus;
  sort_order: number;
  created_by_staff_id: number | null;
  updated_by_staff_id: number | null;
  created_at: string | null;
  updated_at: string | null;
};

export type HospitalChatbotQnaRow = {
  id: number;
  category: string;
  question: string;
  answer: string;
  status: HospitalChatbotQnaStatus;
  sortOrder: number;
  updatedAt: string;
};

export type HospitalChatbotQnaForm = {
  category: string;
  question: string;
  answer: string;
  status: HospitalChatbotQnaStatus;
  sortOrder: string;
};

export type HospitalChatbotQnaSortField =
  "id" | "category" | "question" | "status" | "sort_order" | "created_at" | "updated_at";

export type HospitalChatbotQnaSortState = {
  field: HospitalChatbotQnaSortField;
  direction: "asc" | "desc";
  enabled: boolean;
};

export type HospitalChatbotQnaQuery = {
  q?: string;
  category?: string;
  status?: string;
  sort: HospitalChatbotQnaSortField;
  direction: "asc" | "desc";
  per_page: number;
  page: number;
};

/** 백엔드 sort_order 컬럼이 unsigned int라 그 상한을 그대로 따른다. */
export const MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER = 4_294_967_295;

export const DEFAULT_HOSPITAL_CHATBOT_QNA_FORM: HospitalChatbotQnaForm = {
  category: "",
  question: "",
  answer: "",
  status: "ACTIVE",
  sortOrder: "0",
};

export const DEFAULT_HOSPITAL_CHATBOT_QNA_SORT: HospitalChatbotQnaSortState = {
  field: "sort_order",
  direction: "asc",
  enabled: true,
};

export function normalizeHospitalChatbotQna(item: HospitalChatbotQnaApiItem): HospitalChatbotQnaRow {
  const updatedAt = item.updated_at ? new Date(item.updated_at) : null;

  return {
    id: item.id,
    category: item.category.trim(),
    question: item.question.trim(),
    answer: item.answer.trim(),
    status: item.status,
    sortOrder: Number(item.sort_order ?? 0),
    updatedAt:
      updatedAt && !Number.isNaN(updatedAt.getTime())
        ? new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(updatedAt)
        : "-",
  };
}

export function qnaRowToForm(row: HospitalChatbotQnaRow): HospitalChatbotQnaForm {
  return {
    category: row.category,
    question: row.question,
    answer: row.answer,
    status: row.status,
    sortOrder: String(row.sortOrder),
  };
}

export function validateHospitalChatbotQnaForm(form: HospitalChatbotQnaForm) {
  if (!form.category.trim()) return "분류를 입력해 주세요.";
  if (!form.question.trim()) return "질문을 입력해 주세요.";
  if (!form.answer.trim()) return "답변을 입력해 주세요.";
  if (form.category.trim().length > 100) return "분류는 100자 이하로 입력해 주세요.";
  if (form.question.trim().length > 255) return "질문은 255자 이하로 입력해 주세요.";
  if (form.answer.trim().length > 10_000) return "답변은 10,000자 이하로 입력해 주세요.";

  const rawSortOrder = form.sortOrder.trim();
  if (!rawSortOrder) return "노출 순서를 입력해 주세요.";

  const sortOrder = Number(rawSortOrder);
  if (!Number.isInteger(sortOrder) || sortOrder < 0) return "노출 순서는 0 이상의 정수로 입력해 주세요.";
  if (sortOrder > MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER) {
    return `노출 순서는 ${MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER.toLocaleString()} 이하로 입력해 주세요.`;
  }

  return null;
}

export function buildHospitalChatbotQnaPayload(form: HospitalChatbotQnaForm) {
  return {
    category: form.category.trim(),
    question: form.question.trim(),
    answer: form.answer.trim(),
    status: form.status,
    sort_order: Number(form.sortOrder.trim()),
  };
}

export function parseHospitalChatbotQnaTableState(searchParams: URLSearchParams) {
  const statusParam = searchParams.get("status") ?? "";
  const status = HOSPITAL_CHATBOT_QNA_STATUSES.some((item) => item.value === statusParam) ? statusParam : "";
  const pageParam = Number(searchParams.get("page"));
  const allowedSorts = new Set<HospitalChatbotQnaSortField>([
    "id",
    "category",
    "question",
    "status",
    "sort_order",
    "created_at",
    "updated_at",
  ]);
  const sortParam = searchParams.get("sort");
  const directionParam = searchParams.get("direction");

  return {
    q: searchParams.get("q")?.trim() ?? "",
    category: searchParams.get("category")?.trim() ?? "",
    status,
    page: Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1,
    sortState: {
      field:
        sortParam && allowedSorts.has(sortParam as HospitalChatbotQnaSortField)
          ? (sortParam as HospitalChatbotQnaSortField)
          : DEFAULT_HOSPITAL_CHATBOT_QNA_SORT.field,
      direction: directionParam === "desc" ? "desc" : "asc",
      enabled: true,
    } satisfies HospitalChatbotQnaSortState,
  };
}

export function buildHospitalChatbotQnaQuery({
  q,
  category,
  status,
  sortState,
  page,
}: {
  q: string;
  category: string;
  status: string;
  sortState: HospitalChatbotQnaSortState;
  page: number;
}): HospitalChatbotQnaQuery {
  return {
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(category.trim() ? { category: category.trim() } : {}),
    ...(status ? { status } : {}),
    sort: sortState.field,
    direction: sortState.direction,
    per_page: 20,
    page,
  };
}

export function buildHospitalChatbotQnaQueryString(query: HospitalChatbotQnaQuery) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.status) params.set("status", query.status);
  if (query.sort !== DEFAULT_HOSPITAL_CHATBOT_QNA_SORT.field) params.set("sort", query.sort);
  if (query.direction !== DEFAULT_HOSPITAL_CHATBOT_QNA_SORT.direction) params.set("direction", query.direction);
  if (query.page !== 1) params.set("page", String(query.page));
  return params.toString();
}

export function nextHospitalChatbotQnaSort(current: HospitalChatbotQnaSortState, field: HospitalChatbotQnaSortField) {
  return cycleTableSort(current, field, DEFAULT_HOSPITAL_CHATBOT_QNA_SORT);
}
