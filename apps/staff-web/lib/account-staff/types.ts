export const STAFF_BASE = "/admin-settings/staff";
export const STAFF_ROLES = [
  { value: "beaulab.super_admin", label: "총괄" },
  { value: "beaulab.admin", label: "매니저" },
  { value: "beaulab.staff", label: "사원" },
  { value: "beaulab.dev", label: "개발자" },
];
export const STAFF_STATUSES = [
  { value: "ACTIVE", label: "정상" },
  { value: "SUSPENDED", label: "정지" },
  { value: "BLOCKED", label: "차단" },
];
export const MANAGE_PERMISSIONS = "beaulab.staff.permissions_manage";
export type StaffRow = {
  version: number;
  id: number;
  name: string;
  nickname: string;
  department: string | null;
  job_title: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  role: string | null;
  created_at: string;
  updated_at: string;
  permissions?: string[];
  invitation_status?: "pending" | "completed" | null;
  invitation_delivery_status?: string | null;
  invitation_expires_at?: string | null;
};
export type PermissionItem = { name: string; group: string; menu: string; action: string };
export type RoleTemplate = { role: string; permissions: string[]; version: string };
export type StaffOptions = { roles: typeof STAFF_ROLES; catalog: PermissionItem[]; templates: RoleTemplate[] };
export type StaffQuery = {
  search: string;
  roles: string[];
  statuses: string[];
  date_field: string;
  date_from: string;
  date_to: string;
  sort?: string;
  direction: "asc" | "desc";
  page: number;
  per_page: number;
};
export const DEFAULT_QUERY: StaffQuery = {
  search: "",
  roles: [],
  statuses: [],
  date_field: "created_at",
  date_from: "",
  date_to: "",
  sort: undefined,
  direction: "desc",
  page: 1,
  per_page: 20,
};
export function parseStaffQuery(params: URLSearchParams): StaffQuery {
  return {
    ...DEFAULT_QUERY,
    search: params.get("search") ?? "",
    roles: (params.get("roles") ?? "").split(",").filter((v) => STAFF_ROLES.some((r) => r.value === v)),
    statuses: (params.get("statuses") ?? "").split(",").filter((v) => STAFF_STATUSES.some((r) => r.value === v)),
    date_field: params.get("date_field") === "updated_at" ? "updated_at" : "created_at",
    date_from: params.get("date_from") ?? "",
    date_to: params.get("date_to") ?? "",
    sort: ["id", "name", "created_at", "updated_at"].includes(params.get("sort") ?? "")
      ? params.get("sort")!
      : undefined,
    direction: params.get("direction") === "asc" ? "asc" : "desc",
    page: Math.max(1, Math.floor(Number(params.get("page")) || 1)),
    per_page: 20,
  };
}
export function staffQueryString(query: StaffQuery): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || (key === "direction" && !query.sort)) return;
    const text = Array.isArray(value) ? value.join(",") : String(value);
    if (text) params.set(key, text);
  });
  return params.toString();
}
export function staffDate(value?: string | null): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}
export function staffReturnTo(value: string | null): string {
  return value === STAFF_BASE || value?.startsWith(`${STAFF_BASE}?`) ? value : STAFF_BASE;
}
