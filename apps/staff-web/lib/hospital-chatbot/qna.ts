import { cycleTableSort } from "@/lib/common/sort";

export const HOSPITAL_CHATBOT_QNA_STATUSES = [
  { value: "ACTIVE", label: "노출" },
  { value: "INACTIVE", label: "미노출" },
] as const;

export type HospitalChatbotQnaStatus = (typeof HOSPITAL_CHATBOT_QNA_STATUSES)[number]["value"];

export type HospitalChatbotQnaFolderNode = {
  id: number;
  parent_id: number | null;
  depth: number;
  name: string;
  sort_order: number;
  qna_count: number;
  children: HospitalChatbotQnaFolderNode[];
};

/** 폴더 선택 상자에 쓸 평평한 목록. 소분류는 "대분류 > 소분류"로 보여준다. */
export type HospitalChatbotQnaFolderOption = {
  id: number;
  label: string;
  depth: number;
};

export function flattenFolderOptions(tree: HospitalChatbotQnaFolderNode[]): HospitalChatbotQnaFolderOption[] {
  const options: HospitalChatbotQnaFolderOption[] = [];

  for (const parent of tree) {
    options.push({ id: parent.id, label: parent.name, depth: 1 });
    for (const child of parent.children) {
      options.push({ id: child.id, label: `${parent.name} > ${child.name}`, depth: 2 });
    }
  }

  return options;
}

/** 트리 전체의 Q&A 수. 폴더 자신과 하위를 합친다. */
export function folderTotalCount(folder: HospitalChatbotQnaFolderNode): number {
  return folder.qna_count + folder.children.reduce((sum, child) => sum + child.qna_count, 0);
}

export type HospitalChatbotQnaApiItem = {
  parent_id?: number | null;
  depth?: number;
  parent_path?: string;
  ancestor_ids?: number[];
  id: number;
  folder_id: number | null;
  folder_name: string | null;
  /** folder_id가 정본이다. 이 값은 이관 전 데이터의 사본으로 남아 있다. */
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
  parentId?: number | null;
  depth?: number;
  parentPath?: string;
  ancestorIds?: number[];
  folderId: number | null;
  folderName: string;
  id: number;
  category: string;
  question: string;
  answer: string;
  status: HospitalChatbotQnaStatus;
  sortOrder: number;
  updatedAt: string;
};

export type HospitalChatbotQnaTreeItem = Pick<
  HospitalChatbotQnaApiItem,
  "id" | "parent_id" | "depth" | "parent_path" | "ancestor_ids" | "question" | "status"
>;

export type HospitalChatbotQnaForm = {
  parentId: number | null;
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
  root_id?: number;
  q?: string;
  category?: string;
  status?: string;
  sort?: HospitalChatbotQnaSortField;
  direction?: "asc" | "desc";
  per_page: number;
  page: number;
};

/** 백엔드 sort_order 컬럼이 unsigned int라 그 상한을 그대로 따른다. */
export const MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER = 4_294_967_295;

export const DEFAULT_HOSPITAL_CHATBOT_QNA_FORM: HospitalChatbotQnaForm = {
  parentId: null,
  question: "",
  answer: "",
  status: "ACTIVE",
  sortOrder: "0",
};

export const DEFAULT_HOSPITAL_CHATBOT_QNA_SORT: HospitalChatbotQnaSortState = {
  field: "sort_order",
  direction: "asc",
  enabled: false,
};

export function normalizeHospitalChatbotQna(item: HospitalChatbotQnaApiItem): HospitalChatbotQnaRow {
  const updatedAt = item.updated_at ? new Date(item.updated_at) : null;

  return {
    id: item.id,
    parentId: item.parent_id ?? null,
    depth: item.depth ?? 1,
    parentPath: item.parent_path ?? "",
    ancestorIds: item.ancestor_ids ?? [],
    folderId: item.folder_id,
    folderName: item.folder_name?.trim() || item.category.trim() || "-",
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
    parentId: row.parentId ?? null,
    question: row.question,
    answer: row.answer,
    status: row.status,
    sortOrder: String(row.sortOrder),
  };
}

export function validateHospitalChatbotQnaForm(form: HospitalChatbotQnaForm) {
  if (!form.question.trim()) return "질문을 입력해 주세요.";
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
    parent_id: form.parentId ?? null,
    question: form.question.trim(),
    answer: form.answer.trim(),
    status: form.status,
    sort_order: Number(form.sortOrder.trim()),
  };
}

export function qnaValidationMessage(details: unknown): string {
  if (!details || typeof details !== "object" || !("errors" in details)) return "";
  const errors = details.errors;
  if (!errors || typeof errors !== "object") return "";
  return Object.values(errors)
    .flat()
    .filter((value): value is string => typeof value === "string")
    .join(" ");
}

export function parseHospitalChatbotQnaTableState(searchParams: URLSearchParams) {
  const statusParam = searchParams.get("status") ?? "";
  const status = HOSPITAL_CHATBOT_QNA_STATUSES.filter((item) => statusParam.split(",").includes(item.value))
    .map((item) => item.value)
    .join(",");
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
    rootId:
      Number.isSafeInteger(Number(searchParams.get("root_id"))) && Number(searchParams.get("root_id")) > 0
        ? Number(searchParams.get("root_id"))
        : null,
    status,
    page: Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1,
    sortState: {
      field:
        sortParam && allowedSorts.has(sortParam as HospitalChatbotQnaSortField)
          ? (sortParam as HospitalChatbotQnaSortField)
          : DEFAULT_HOSPITAL_CHATBOT_QNA_SORT.field,
      direction: directionParam === "desc" ? "desc" : "asc",
      enabled: Boolean(sortParam || directionParam),
    } satisfies HospitalChatbotQnaSortState,
  };
}

export function buildHospitalChatbotQnaQuery({
  q,
  rootId,
  status,
  sortState,
  page,
}: {
  q: string;
  rootId?: number | null;
  status: string;
  sortState: HospitalChatbotQnaSortState;
  page: number;
}): HospitalChatbotQnaQuery {
  return {
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(rootId ? { root_id: rootId } : {}),
    ...(status ? { status } : {}),
    sort: sortState.enabled ? sortState.field : undefined,
    direction: sortState.enabled ? sortState.direction : undefined,
    per_page: 20,
    page,
  };
}

export function buildHospitalChatbotQnaQueryString(query: HospitalChatbotQnaQuery) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.root_id) params.set("root_id", String(query.root_id));
  if (query.status) params.set("status", query.status);
  if (query.sort) params.set("sort", query.sort);
  if (query.sort && query.direction) params.set("direction", query.direction);
  if (query.page !== 1) params.set("page", String(query.page));
  return params.toString();
}

export function nextHospitalChatbotQnaSort(current: HospitalChatbotQnaSortState, field: HospitalChatbotQnaSortField) {
  return cycleTableSort(current, field, DEFAULT_HOSPITAL_CHATBOT_QNA_SORT);
}
