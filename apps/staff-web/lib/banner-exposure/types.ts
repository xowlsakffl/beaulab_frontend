import type { DataTableMeta } from "@beaulab/ui-admin";

export const BANNER_API = "/banner-exposures";
export const BANNER_PATH = "/content-manage/banners";
export const OTHER_BANNER_PATH = "/content-manage/other-exposures";
export const MAIN_PLACEMENTS = [
  { value: "MAIN_POPUP", label: "메인 팝업" },
  { value: "MAIN_VERTICAL_BANNER", label: "메인 세로배너" },
  { value: "MAIN_HORIZONTAL_BANNER", label: "메인 가로배너" },
] as const;
export const OTHER_PLACEMENTS = [
  { value: "CONSULT_MEMO", label: "상담메모장" },
  { value: "SEARCH", label: "검색창" },
] as const;
export const PLACEMENTS = [...MAIN_PLACEMENTS, ...OTHER_PLACEMENTS];
export type Placement = (typeof PLACEMENTS)[number]["value"];
export function bannerExposurePermission(placement: Placement, action: "show" | "create" | "update" | "delete") {
  const scope = OTHER_PLACEMENTS.some((item) => item.value === placement) ? "other_exposure" : "banner_exposure";
  return `beaulab.${scope}.${action}`;
}

export function placementOf(value: string | null): Placement {
  return PLACEMENTS.find((item) => item.value === value)?.value ?? "MAIN_POPUP";
}
export const CONNECTIONS = [
  { value: "EXHIBITION", label: "기획전" },
  { value: "PAGE", label: "페이지" },
  { value: "AD", label: "광고" },
];
export const TARGETS = [
  { value: "HOSPITAL", label: "병의원" },
  { value: "EVENT", label: "이벤트" },
  { value: "NOTICE", label: "공지사항" },
  { value: "EXTERNAL", label: "외부 링크" },
];
export type TargetType = "HOSPITAL" | "EVENT" | "NOTICE" | "EXTERNAL";
export type BannerDetail = {
  id: number;
  placement: Placement;
  title: string;
  connection_type: "EXHIBITION" | "PAGE" | "AD";
  target_type: TargetType;
  target_id: number | null;
  target_name: string | null;
  category_id: number | null;
  category_name: string | null;
  external_url: string | null;
  open_mode: "IN_APP" | "BROWSER";
  status: "ACTIVE" | "INACTIVE";
  start_at: string;
  end_at: string;
  image: { id: number; path: string; file_name: string } | null;
  manager_name: string | null;
  updated_at: string;
};
export type BannerRow = BannerDetail & {
  exposure_status: "UPCOMING" | "ACTIVE" | "SUSPENDED" | "PRIVATE" | "ENDED";
  source_key: string;
  active: boolean;
  progress: "CURRENT" | "UPCOMING" | "ENDED";
  click_count: number;
  reason: string | null;
};
export type BannerBoard = {
  active: BannerRow[];
  inactive: { items: BannerRow[]; meta: DataTableMeta };
  count: number;
  limit: number;
  can_register: boolean;
  active_keys: string[];
  revision: number;
};
export { apiErrorMessage, dateInput, exposureDate as bannerDate } from "@/lib/common/exposure";
export type { TargetOption, TargetPage } from "@/lib/common/exposure";
export type BannerFilters = { q: string; connection_type: string; start_date: string; end_date: string };
export const EMPTY_FILTERS: BannerFilters = { q: "", connection_type: "", start_date: "", end_date: "" };
