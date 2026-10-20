import { StatusValueBadge, type BadgeColor } from "@beaulab/ui-admin";

const statuses: Record<string, { label: string; color: BadgeColor }> = {
  ACTIVE: { label: "정상", color: "success" },
  SUSPENDED: { label: "운영중지", color: "orange" },
  WITHDRAWN: { label: "탈퇴", color: "error" },
};
const reviews: Record<string, { label: string; color: BadgeColor }> = {
  NOT_APPLIED: { label: "미검수", color: "light" },
  PENDING: { label: "신청", color: "info" },
  REVIEWING: { label: "검수", color: "orange" },
  APPROVED: { label: "승인", color: "success" },
  REJECTED: { label: "반려", color: "error" },
};

export function HospitalStatusBadge({
  value,
  kind = "hospital",
}: {
  value?: string;
  kind?: "hospital" | "review" | "account";
}) {
  const status =
    kind === "review"
      ? reviews[value ?? ""]
      : kind === "account" && value === "SUSPENDED"
        ? { label: "정지", color: "orange" as const }
        : kind === "account" && value === "BLOCKED"
          ? { label: "차단", color: "error" as const }
          : statuses[value ?? ""];
  return <StatusValueBadge label={status?.label || "-"} color={status?.color || "gray"} />;
}
