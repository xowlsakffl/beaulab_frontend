import type { DataTableMeta } from "@beaulab/ui-admin";

export const REVIEW_API = "/review-exposures";
export const REVIEW_PATH = "/content-manage/reviews";
export const GROUPS = [
  { value: "SURGERY", label: "성형" },
  { value: "PETIT", label: "쁘띠" },
] as const;
export type Group = (typeof GROUPS)[number]["value"];
export type Placement = Group;
export const PLACEMENT_LABELS: Record<Placement, string> = { SURGERY: "성형 후기", PETIT: "쁘띠 후기" };
export type Category = { id: number; name: string; group_code: "SURGERY" | "TREATMENT" };
export type Scope = { placement: Placement; category_id?: number };
export function scopeParams(scope: Scope): Record<string, string> {
  return { placement: scope.placement, ...(scope.category_id ? { category_id: String(scope.category_id) } : {}) };
}
export type ReviewDetail = {
  id: number;
  source_key: string;
  review_id: number;
  name: string;
  hospital_name: string | null;
  image: import("@/lib/hospital-review/list").HospitalReviewMediaAsset | null;
  image_count: number;
  status: "ACTIVE" | "INACTIVE";
  start_at: string;
  end_at: string;
  manager_name: string | null;
  updated_at: string;
};
export type ReviewRow = ReviewDetail & {
  click_count: number;
  exposure_status: "UPCOMING" | "ACTIVE" | "SUSPENDED" | "PRIVATE" | "ENDED";
  active: boolean;
};
export type ReviewBoard = {
  active: ReviewRow[];
  inactive: { items: ReviewRow[]; meta: DataTableMeta };
  active_keys: string[];
  count: number;
  limit: number;
  revision: number;
};
