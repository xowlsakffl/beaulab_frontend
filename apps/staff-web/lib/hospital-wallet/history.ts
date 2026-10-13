import type { BadgeColor, DatePresetOption } from "@beaulab/ui-admin";
import type { DateRange } from "react-day-picker";
import { cycleTableSort } from "@/lib/common/sort";

import {
  STANDARD_DATE_PRESET_OPTIONS,
  buildPresetDateRange,
  formatLocalDate,
  mapDateRange,
  parseDateParam as parseCommonDateParam,
} from "@/lib/common/date-range-filter";

export type WalletOperationTypeGroup = "CHARGE" | "USAGE" | "REFUND" | "SERVICE" | "ALL";
export type WalletOperationStatus = "PENDING" | "COMPLETED" | "CANCELED" | "REJECTED" | "FAILED";
export type WalletOperationSortField = "id" | "created_at" | "amount";
export type SortDirection = "asc" | "desc";

export type WalletOperationApiItem = {
  id: number;
  transaction_id?: number | null;
  hospital?: { id: number; name?: string | null } | null;
  type?: string | null;
  type_label?: string | null;
  status?: string | null;
  status_label?: string | null;
  direction?: string | null;
  amount?: number | null;
  signed_amount?: number | null;
  reference?: { type?: string | null; id?: number | null; label?: string | null } | null;
  reason?: string | null;
  actor_label?: string | null;
  payment?: {
    payment_method?: string | null;
    provider?: string | null;
    depositor_name?: string | null;
    supply_amount?: number | null;
    vat_amount?: number | null;
    payment_amount?: number | null;
    paid_at?: string | null;
  } | null;
  refund?: {
    supply_amount?: number | null;
    vat_amount?: number | null;
    refund_amount?: number | null;
    has_business_registration_file?: boolean | null;
    has_bankbook_file?: boolean | null;
    rejection_reason?: string | null;
  } | null;
  created_at?: string | null;
  processed_at?: string | null;
};

export type WalletOperationRow = {
  id: number;
  transactionId: number | null;
  hospitalId: number | null;
  hospitalName: string;
  type: string;
  typeLabel: string;
  status: string;
  statusLabel: string;
  amount: number;
  signedAmount: number;
  referenceLabel: string;
  reason: string;
  actorLabel: string;
  depositorName: string;
  paymentAmount: number | null;
  refundAmount: number | null;
  hasBusinessRegistrationFile: boolean;
  hasBankbookFile: boolean;
  rejectionReason: string;
  createdAt: string;
};

export type WalletOperationFilters = {
  dateRange: string;
  startDate: string;
  endDate: string;
  statuses: WalletOperationStatus[];
};

export type WalletOperationSortState = {
  field: WalletOperationSortField;
  direction: SortDirection;
  enabled: boolean;
};

export type WalletOperationsQuery = {
  q?: string;
  type_group: WalletOperationTypeGroup;
  "statuses[]"?: WalletOperationStatus[];
  start_date?: string;
  end_date?: string;
  sort: WalletOperationSortField;
  direction: SortDirection;
  per_page: number;
  page: number;
};

export const WALLET_OPERATION_TABS = [
  { value: "CHARGE", label: "충전" },
  { value: "USAGE", label: "소진" },
  { value: "REFUND", label: "환불" },
  { value: "SERVICE", label: "서비스 적립/회수" },
  { value: "ALL", label: "전체" },
] as const;

export const CHARGE_STATUS_OPTIONS: { value: WalletOperationStatus; label: string }[] = [
  { value: "PENDING", label: "입금대기" },
  { value: "COMPLETED", label: "완료" },
  { value: "CANCELED", label: "취소" },
];

export const WALLET_OPERATION_DATE_PRESETS = STANDARD_DATE_PRESET_OPTIONS satisfies readonly DatePresetOption[];

export type WalletOperationDatePresetKey = (typeof WALLET_OPERATION_DATE_PRESETS)[number]["key"];

export const DEFAULT_WALLET_OPERATION_FILTERS: WalletOperationFilters = {
  dateRange: "",
  startDate: "",
  endDate: "",
  statuses: [],
};

export const DEFAULT_WALLET_OPERATION_SORT: WalletOperationSortState = {
  field: "created_at",
  direction: "desc",
  enabled: false,
};

export const DEFAULT_WALLET_OPERATION_PER_PAGE = 15;

const TAB_VALUES = new Set<WalletOperationTypeGroup>(WALLET_OPERATION_TABS.map((item) => item.value));
const STATUS_VALUES = new Set<WalletOperationStatus>(CHARGE_STATUS_OPTIONS.map((item) => item.value));
const SORT_FIELDS = new Set<WalletOperationSortField>(["id", "created_at", "amount"]);

function parseListParam(value: string | null) {
  return value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

function parseDateParam(value: string | null) {
  return parseCommonDateParam(value);
}

export function normalizeWalletOperation(item: WalletOperationApiItem): WalletOperationRow {
  const amount = Math.max(0, Math.trunc(Number(item.amount ?? 0)));

  return {
    id: Number(item.id),
    transactionId: item.transaction_id ? Number(item.transaction_id) : null,
    hospitalId: item.hospital?.id ? Number(item.hospital.id) : null,
    hospitalName: item.hospital?.name?.trim() || "-",
    type: item.type?.trim() || "",
    typeLabel: item.type_label?.trim() || "-",
    status: item.status?.trim() || "",
    statusLabel: item.status_label?.trim() || "-",
    amount,
    signedAmount: Number.isFinite(Number(item.signed_amount)) ? Math.trunc(Number(item.signed_amount)) : amount,
    referenceLabel: item.reference?.label?.trim() || "-",
    reason: item.reason?.trim() || "-",
    actorLabel: item.actor_label?.trim() || "-",
    depositorName: item.payment?.depositor_name?.trim() || "-",
    paymentAmount: item.payment ? Math.max(0, Math.trunc(Number(item.payment.payment_amount ?? 0))) : null,
    refundAmount: item.refund ? Math.max(0, Math.trunc(Number(item.refund.refund_amount ?? 0))) : null,
    hasBusinessRegistrationFile: Boolean(item.refund?.has_business_registration_file),
    hasBankbookFile: Boolean(item.refund?.has_bankbook_file),
    rejectionReason: item.refund?.rejection_reason?.trim() || "-",
    createdAt: formatWalletOperationDateTime(item.created_at),
  };
}

export function formatWalletOperationDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return `${formatLocalDate(date)} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
}

export function formatWalletOperationPoint(value: number) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toLocaleString("ko-KR")} P`;
}

export function walletOperationStatusColor(status: string): BadgeColor {
  switch (status) {
    case "PENDING":
      return "info";
    case "COMPLETED":
      return "success";
    case "CANCELED":
    case "REJECTED":
    case "FAILED":
      return "error";
    default:
      return "light";
  }
}

export function buildWalletOperationPresetDateRange(preset: WalletOperationDatePresetKey): DateRange {
  return buildPresetDateRange(preset);
}

export function mapWalletOperationDateRange(
  range?: DateRange,
): Pick<WalletOperationFilters, "dateRange" | "startDate" | "endDate"> {
  const mappedRange = mapDateRange(range);
  return { dateRange: mappedRange.label, startDate: mappedRange.startDate, endDate: mappedRange.endDate };
}

export function parseWalletOperationsTableState(searchParams: URLSearchParams) {
  const tabParam = searchParams.get("tab") as WalletOperationTypeGroup | null;
  const sortParam = searchParams.get("sort") as WalletOperationSortField | null;
  const directionParam = searchParams.get("direction");
  const hasValidSort = Boolean(sortParam && SORT_FIELDS.has(sortParam));
  const startDate = searchParams.get("start_date") ?? "";
  const endDate = searchParams.get("end_date") ?? "";
  const from = parseDateParam(startDate);
  const to = parseDateParam(endDate);
  const dateRange = from ? { from, to } : undefined;
  const parsedPage = Number(searchParams.get("page"));

  return {
    tab: tabParam && TAB_VALUES.has(tabParam) ? tabParam : ("CHARGE" as const),
    searchKeyword: searchParams.get("q")?.trim() ?? "",
    filters: {
      dateRange: dateRange ? mapWalletOperationDateRange(dateRange).dateRange : "",
      startDate,
      endDate,
      statuses: parseListParam(searchParams.get("status")).filter((value): value is WalletOperationStatus =>
        STATUS_VALUES.has(value as WalletOperationStatus),
      ),
    },
    draftDateRange: dateRange,
    sortState: {
      field: hasValidSort ? (sortParam as WalletOperationSortField) : DEFAULT_WALLET_OPERATION_SORT.field,
      direction: directionParam === "asc" ? ("asc" as const) : ("desc" as const),
      enabled: hasValidSort || directionParam === "asc" || directionParam === "desc",
    },
    page: Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
}

export function buildWalletOperationsQuery({
  tab,
  searchKeyword,
  filters,
  sortState,
  page,
}: {
  tab: WalletOperationTypeGroup;
  searchKeyword: string;
  filters: WalletOperationFilters;
  sortState: WalletOperationSortState;
  page: number;
}): WalletOperationsQuery {
  const query: WalletOperationsQuery = {
    type_group: tab,
    sort: sortState.field,
    direction: sortState.direction,
    per_page: DEFAULT_WALLET_OPERATION_PER_PAGE,
    page,
  };

  if (searchKeyword.trim()) query.q = searchKeyword.trim();
  if (filters.startDate) query.start_date = filters.startDate;
  if (filters.endDate) query.end_date = filters.endDate;
  if (tab === "CHARGE" && filters.statuses.length > 0) query["statuses[]"] = filters.statuses;

  return query;
}

export function buildWalletOperationsQueryString(query: WalletOperationsQuery, sortState: WalletOperationSortState) {
  const params = new URLSearchParams();
  if (query.type_group !== "CHARGE") params.set("tab", query.type_group);
  if (query.q) params.set("q", query.q);
  if (query.start_date) params.set("start_date", query.start_date);
  if (query.end_date) params.set("end_date", query.end_date);
  if (query["statuses[]"]?.length) params.set("status", query["statuses[]"].join(","));
  if (sortState.enabled) {
    params.set("sort", query.sort);
    params.set("direction", query.direction);
  }
  if (query.page !== 1) params.set("page", String(query.page));
  return params.toString();
}

export function nextWalletOperationSortState(
  current: WalletOperationSortState,
  field: WalletOperationSortField,
): WalletOperationSortState {
  return cycleTableSort(current, field, DEFAULT_WALLET_OPERATION_SORT);
}
