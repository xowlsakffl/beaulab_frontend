import type { DataTableMeta } from "@beaulab/ui-admin";

export const VIDEO_API = "/video-exposures";
export const VIDEO_PATH = "/content-manage/videos";
export const GROUPS = [
  { value: "SURGERY", label: "성형" },
  { value: "PETIT", label: "쁘띠" },
] as const;
export type Group = (typeof GROUPS)[number]["value"];
export type Placement = Group;
export const PLACEMENT_LABELS: Record<Placement, string> = { SURGERY: "성형 동영상", PETIT: "쁘띠 동영상" };
export type Category = { id: number; name: string; group_code: "SURGERY" | "TREATMENT" };
export type Scope = { placement: Placement; category_id?: number };
export function scopeParams(scope: Scope): Record<string, string> {
  return { placement: scope.placement, ...(scope.category_id ? { category_id: String(scope.category_id) } : {}) };
}
export type VideoDetail = {
  id: number;
  source_key: string;
  video_id: number;
  name: string;
  hospital_name: string | null;
  image: { id: number; path: string; metadata?: Record<string, unknown> | null } | null;
  status: "ACTIVE" | "INACTIVE";
  start_at: string;
  end_at: string;
  manager_name: string | null;
  updated_at: string;
};
export type VideoRow = VideoDetail & {
  click_count: number;
  exposure_status: "UPCOMING" | "ACTIVE" | "SUSPENDED" | "PRIVATE" | "ENDED";
  active: boolean;
};
export type VideoBoard = {
  active: VideoRow[];
  inactive: { items: VideoRow[]; meta: DataTableMeta };
  active_keys: string[];
  count: number;
  limit: number;
  revision: number;
};
