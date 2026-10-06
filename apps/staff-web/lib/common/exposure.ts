import type { DataTableMeta } from "@beaulab/ui-admin";

export type TargetOption = {
  id: number;
  name: string;
  image?: { id: number; path: string; metadata?: unknown } | null;
  image_count?: number;
  business_number?: string | null;
  hospital_name?: string | null;
  start_at?: string | null;
  end_at?: string | null;
};
export type TargetPage = { items: TargetOption[]; meta: DataTableMeta };
export function exposureDate(value?: string | null): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}
export function dateInput(value?: string | null): string {
  if (!value) return "";
  return new Date(new Date(value).getTime() + 9 * 3600000).toISOString().slice(0, 16);
}
export function apiErrorMessage(error: { message: string; details?: unknown }): string {
  const details = error.details;
  if (
    details &&
    typeof details === "object" &&
    "errors" in details &&
    details.errors &&
    typeof details.errors === "object"
  ) {
    const messages = Object.values(details.errors)
      .flat()
      .filter((item): item is string => typeof item === "string");
    if (messages.length) return messages.join(" ");
  }
  return error.message;
}
