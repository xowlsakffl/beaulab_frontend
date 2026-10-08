import { parseDateParam } from "@/lib/common/date-range-filter";
import { type TableSortState } from "@/lib/common/sort";
import { HOSPITAL_STATUS_OPTIONS } from "@/lib/hospital/list";

export type VideoConsentRow = {
  id: number;
  name: string;
  department: string;
  department_label: string;
  total_video_count: number;
  visible_video_count: number;
  video_consented_at: string | null;
  status: string;
  status_label: string;
};

export type VideoConsentFilters = {
  q: string;
  departments: string[];
  statuses: string[];
  start_date: string;
  end_date: string;
};

export const VIDEO_CONSENT_SORT_FIELDS = [
  "id",
  "name",
  "department",
  "total_video_count",
  "visible_video_count",
  "video_consented_at",
  "status",
] as const;
export type VideoConsentSortField = (typeof VIDEO_CONSENT_SORT_FIELDS)[number];
export type VideoConsentSort = TableSortState<VideoConsentSortField>;
export type VideoConsentQuery = VideoConsentFilters & { page: number; sort: VideoConsentSort };

export const VIDEO_CONSENTS_PER_PAGE = 15;
export const DEFAULT_VIDEO_CONSENT_SORT: VideoConsentSort = { field: "id", direction: "desc", enabled: false };
export const EMPTY_VIDEO_CONSENT_FILTERS: VideoConsentFilters = {
  q: "",
  departments: [],
  statuses: [],
  start_date: "",
  end_date: "",
};

export function videoConsentFilters(query: VideoConsentFilters): VideoConsentFilters {
  return {
    q: query.q,
    departments: [...query.departments],
    statuses: [...query.statuses],
    start_date: query.start_date,
    end_date: query.end_date,
  };
}

export function parseVideoConsentQuery(params: URLSearchParams): VideoConsentQuery {
  const selected = (key: string, options: { value: string }[]) =>
    options.map((option) => option.value).filter((value) => (params.get(key) ?? "").split(",").includes(value));
  const start = params.get("start_date") ?? "";
  const end = params.get("end_date") ?? "";
  const validRange = !start || !end || start <= end;
  const field = VIDEO_CONSENT_SORT_FIELDS.find((value) => value === params.get("sort"));
  const page = Number(params.get("page"));
  return {
    q: (params.get("q") ?? "").trim().slice(0, 100),
    departments: [
      ...new Set((params.get("department") ?? "").split(",").filter((value) => /^[A-Z0-9_]{1,30}$/.test(value))),
    ],
    statuses: selected("status", HOSPITAL_STATUS_OPTIONS),
    start_date: validRange && parseDateParam(start) ? start : "",
    end_date: validRange && parseDateParam(end) ? end : "",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    sort: field
      ? { field, direction: params.get("direction") === "asc" ? "asc" : "desc", enabled: true }
      : DEFAULT_VIDEO_CONSENT_SORT,
  };
}

export function videoConsentApiQuery(query: VideoConsentQuery) {
  return {
    q: query.q || undefined,
    department: query.departments.length ? query.departments.join(",") : undefined,
    status: query.statuses.length ? query.statuses.join(",") : undefined,
    start_date: query.start_date || undefined,
    end_date: query.end_date || undefined,
    sort: query.sort.enabled ? query.sort.field : undefined,
    direction: query.sort.enabled ? query.sort.direction : undefined,
    page: query.page,
    per_page: VIDEO_CONSENTS_PER_PAGE,
  };
}

export function videoConsentSearch(query: VideoConsentQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(videoConsentApiQuery(query))) {
    if (value === undefined || key === "per_page" || (key === "page" && value === 1)) continue;
    params.set(key, String(value));
  }
  return params.toString();
}
