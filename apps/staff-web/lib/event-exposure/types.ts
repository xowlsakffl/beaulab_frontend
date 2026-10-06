import type { DataTableMeta } from "@beaulab/ui-admin";

export const EVENT_API = "/event-exposures";
export const EVENT_PATH = "/admin-settings/event-display-positions";
export const GROUPS = [
  { value: "SURGERY", label: "성형이벤트" },
  { value: "PETIT", label: "쁘띠이벤트" },
] as const;
export const SLOTS = ["TOP_BANNER", "HOT_EVENT", "CATEGORY_BANNER"] as const;
export type Group = (typeof GROUPS)[number]["value"];
export type Slot = (typeof SLOTS)[number];
export type Placement = `${Group}_${Slot}`;
export const PLACEMENT_LABELS: Record<Placement, string> = {
  SURGERY_TOP_BANNER: "성형 상단배너",
  SURGERY_HOT_EVENT: "성형 HOT이벤트",
  SURGERY_CATEGORY_BANNER: "성형 카테고리별 상단배너",
  PETIT_TOP_BANNER: "쁘띠 상단배너",
  PETIT_HOT_EVENT: "쁘띠 HOT이벤트",
  PETIT_CATEGORY_BANNER: "쁘띠 카테고리별 상단배너",
};
export type Category = { id: number; name: string; group_code: "SURGERY" | "TREATMENT" };
export type Scope = { placement: Placement; category_id?: number };
export function scopeParams(scope: Scope): Record<string, string> {
  return { placement: scope.placement, ...(scope.category_id ? { category_id: String(scope.category_id) } : {}) };
}
export function slotLabel(group: Group, slot: Slot) {
  return slot === "HOT_EVENT"
    ? `${group === "SURGERY" ? "성형" : "쁘띠"} HOT이벤트`
    : slot === "TOP_BANNER"
      ? "상단배너"
      : "카테고리별 상단배너";
}
export type EventDetail = {
  id: number;
  source_key: string;
  is_ad: boolean;
  event_id: number;
  name: string;
  hospital_name: string | null;
  image: { id: number; path: string; file_name: string } | null;
  status: "ACTIVE" | "INACTIVE";
  start_at: string;
  end_at: string;
  event_start_at: string | null;
  event_end_at: string | null;
  manager_name: string | null;
  updated_at: string;
};
export type EventRow = EventDetail & {
  click_count: number;
  exposure_status: "UPCOMING" | "ACTIVE" | "SUSPENDED" | "PRIVATE" | "ENDED";
  active: boolean;
};
export type EventBoard = {
  active: EventRow[];
  inactive: { items: EventRow[]; meta: DataTableMeta };
  active_keys: string[];
  count: number;
  limit: number;
  revision: number;
};
