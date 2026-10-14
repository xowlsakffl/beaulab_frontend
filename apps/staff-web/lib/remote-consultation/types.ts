import type { BadgeColor } from "@beaulab/ui-admin";

export const CONSULTATION_PATH = "/customer-db-manage/consultations";
export const CONSULTATION_PERMISSIONS = {
  show: "beaulab.remote_consultation.show",
  statusUpdate: "beaulab.remote_consultation.approve",
  assign: "beaulab.remote_consultation.assign",
} as const;
export type Category = { id: number; name: string };
export type ConsultationImage = {
  id: number;
  url: string;
  slot: string | null;
  collection: "member_images" | "style_images";
};
export type ConsultationRow = {
  id: number;
  created_at: string;
  name: string;
  birth_date: string;
  gender: "MALE" | "FEMALE";
  phone: string;
  approval_status: "PENDING" | "REVIEWING" | "APPROVED" | "REJECTED";
  categories: Category[];
  image: ConsultationImage | null;
  answer_count: number;
  assigned_count: number;
};

export function consultationApprovalStatusColor(status: ConsultationRow["approval_status"]): BadgeColor {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "error";
  if (status === "REVIEWING") return "warning";
  return "info";
}
export type Quote = {
  id: number;
  hospital_id: number;
  hospital_name: string;
  selection_type: "SELECTED" | "RANDOM";
  status: "WAITING" | "ANSWERED";
  matched_categories: Category[];
  quoted_categories: Category[];
  total_amount: number | null;
  answered_at: string | null;
  recommended_events: { id: number; title: string; price: number | null; image_url?: string | null }[];
  answer?: string | null;
};
export type ConsultationDetail = ConsultationRow & {
  surgery_timing: string;
  height_cm: number | null;
  budget_amount: number | null;
  special_conditions: string[];
  desired_style: string | null;
  inquiry: string | null;
  approved_at: string | null;
  approved_by: string | null;
  requested_hospitals: { id: number; name: string }[];
  images: ConsultationImage[];
  quotes: Quote[];
};
export const TIMING_LABELS: Record<string, string> = {
  WITHIN_1_MONTH: "1개월 이내",
  WITHIN_2_MONTHS: "2개월 이내",
  WITHIN_3_MONTHS: "3개월 이내",
  WITHIN_4_MONTHS: "4개월 이내",
  WITHIN_6_MONTHS: "6개월 이내",
  UNDECIDED: "미정",
};
export const CONDITION_LABELS: Record<string, string> = {
  REVISION: "재수술이에요.",
  RECENT_SURGERY: "6개월 이내 수술 이력이 있어요.",
  SIDE_EFFECT: "수술 후 부작용을 겪고 있어요.",
  FUNCTIONAL_ISSUE: "선천 / 후천적 기능 문제가 있어요.",
};
export const money = (value: number | null) => (value === null ? "—" : `${value.toLocaleString("ko-KR")}원`);
export const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const categoryNames = (items: Category[]) => items.map((item) => item.name).join(" · ") || "—";
export const FILTER_KEYS = [
  "q",
  "gender",
  "approval_status",
  "start_date",
  "end_date",
  "birth_year_from",
  "birth_year_to",
] as const;
export type Filters = Record<(typeof FILTER_KEYS)[number], string>;
export function parseFilters(params: Pick<URLSearchParams, "get">): Filters {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ""])) as Filters;
}
export function filterQuery(filters: Filters, page = 1): string {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) if (filters[key]) query.set(key, filters[key]);
  if (page > 1) query.set("page", String(page));
  return query.toString();
}
export function safeReturnTo(value: string | null): string {
  return value === CONSULTATION_PATH || value?.startsWith(`${CONSULTATION_PATH}?`) ? value : CONSULTATION_PATH;
}
