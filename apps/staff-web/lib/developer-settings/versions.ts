export type Platform = "android" | "ios";
export const platformNames: Record<Platform, string> = { android: "Android", ios: "iOS" };
export type VersionSettings = {
  latest_version: string | null;
  minimum_version: string | null;
  force_update: boolean;
  store_url: string | null;
  message: string | null;
};
export type VersionPolicy = VersionSettings & {
  platform: Platform;
  revision: number;
  updated_at?: string | null;
  updated_by_name?: string | null;
};
export type VersionHistory = {
  id: number;
  platform: Platform;
  revision: number;
  before: VersionSettings;
  after: VersionSettings;
  staff_name: string;
  reason: string;
  release_confirmed: boolean;
  created_at: string;
};
export const versionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
export function compareVersions(left: string, right: string) {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}
export function policyChanges(row: VersionHistory): string[] {
  const labels = {
    latest_version: "최신 배포 버전",
    minimum_version: "최소 허용 버전",
    force_update: "강제 업데이트",
    store_url: "스토어 링크",
    message: "업데이트 안내",
  } as const;
  return (Object.keys(labels) as (keyof typeof labels)[])
    .filter((key) => row.before[key] !== row.after[key])
    .map((key) => {
      const display = (value: VersionPolicy[typeof key]) =>
        typeof value === "boolean" ? (value ? "켜짐" : "꺼짐") : value || "미설정";
      return `${labels[key]}: ${display(row.before[key])} → ${display(row.after[key])}`;
    });
}
export function developerError(value: unknown): string {
  return value instanceof Error ? value.message : "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
export function validationErrors(details: unknown): Record<string, string> {
  if (
    !details ||
    typeof details !== "object" ||
    !("errors" in details) ||
    !details.errors ||
    typeof details.errors !== "object"
  )
    return {};
  return Object.fromEntries(
    Object.entries(details.errors).flatMap(([key, value]) => {
      const message = Array.isArray(value) ? value[0] : value;
      return typeof message === "string" ? [[key, message]] : [];
    }),
  );
}
