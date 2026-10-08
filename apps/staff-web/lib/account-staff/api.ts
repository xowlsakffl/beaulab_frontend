import { isApiSuccess } from "@beaulab/types";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import type { StaffOptions, StaffQuery, StaffRow } from "./types";

export async function fetchStaffRows(query: StaffQuery, signal: AbortSignal) {
  const response = await api.get<StaffRow[]>(
    "/staffs",
    { ...query, date_from: query.date_from || undefined, date_to: query.date_to || undefined },
    { signal },
  );
  if (!isApiSuccess(response)) throw new Error(response.error.message);
  return { rows: response.data, meta: response.meta as DataTableMeta | null };
}
export async function fetchStaffOptions(signal: AbortSignal) {
  const response = await api.get<StaffOptions>("/staffs/options", {}, { signal });
  if (!isApiSuccess(response)) throw new Error(response.error.message);
  return response.data;
}
export function staffError(error: unknown) {
  return error instanceof Error ? error.message : "요청을 처리하지 못했습니다.";
}
