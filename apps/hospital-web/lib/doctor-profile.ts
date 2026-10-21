import type { BadgeColor } from "@beaulab/ui-admin";
import type { ProfileChangeRequest, ProfileMedia } from "./hospital-profile";

export const doctorStatus = {
  PENDING: { label: "신청", color: "info" },
  REVIEWING: { label: "검수", color: "warning" },
  APPROVED: { label: "승인", color: "success" },
  REJECTED: { label: "반려", color: "error" },
} satisfies Record<string, { label: string; color: BadgeColor }>;
export const doctorStatusView = (status: string) =>
  doctorStatus[status as keyof typeof doctorStatus] ?? { label: "미검수", color: "light" as BadgeColor };
export type DoctorMediaKey = "profile_image" | "license_image" | "specialist_certificate_image";
export const doctorMediaLabels: Record<DoctorMediaKey, string> = {
  profile_image: "프로필 사진", license_image: "의사면허증", specialist_certificate_image: "전문의 증명서",
};
export type DoctorCard = {
  id: number; name: string; position: string | null; specialist_field: string; specialist_label: string;
  allow_status: string; status: string; profile_image: ProfileMedia | null; categories: { id: number; name: string }[];
  created_at: string; has_unread: boolean;
};
export type DoctorDetail = Omit<DoctorCard, "profile_image"> & {
  gender: string | null; career_started_at: string | null; license_number: string;
  educations: string[] | null; careers: string[] | null; etc_contents: string[] | null;
  category_ids: number[]; revision: string; decision_reason: string | null;
  profile_image: ProfileMedia[]; license_image: ProfileMedia[]; specialist_certificate_image: ProfileMedia[];
  latest_request: ProfileChangeRequest | null;
};
export type DoctorOptions = {
  positions: string[]; specialist_fields: Record<string, string>; can_edit: boolean;
  categories: { id: number; name: string; full_path: string; group_code: string; enabled: boolean }[];
};
export type DoctorDraft = {
  name: string; gender: string; position: string; career_started_at: string; license_number: string; specialist_field: string;
  educations: string[]; careers: string[]; etc_contents: string[]; category_ids: number[];
};
export function doctorDraft(doctor: DoctorDetail | null): DoctorDraft {
  return {
    name: doctor?.name ?? "", gender: doctor?.gender ?? "", position: doctor?.position ?? "",
    career_started_at: doctor?.career_started_at ?? "", license_number: doctor?.license_number ?? "",
    specialist_field: doctor?.specialist_field ?? "NONE", educations: doctor?.educations ?? [],
    careers: doctor?.careers ?? [], etc_contents: doctor?.etc_contents ?? [], category_ids: doctor?.category_ids ?? [],
  };
}
