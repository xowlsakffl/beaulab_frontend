import type { WebLoginResponse } from "@beaulab/api-client/web";
import type { DataTableMeta } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";

export type StaffLoginResponse = WebLoginResponse<"staff">;
export type LoginChallenge = {
  two_factor_required: true;
  challenge_id: string;
  expires_at: string;
  method: "totp";
  recovery_available: boolean;
};
export type Enrollment = {
  enrollment_required: true;
  challenge_id: string;
  secret: string;
  otpauth_uri: string;
  expires_at: string;
};
export type EnrollmentResult = { completed: true; recovery_codes: string[] };
export type Invitation = {
  purpose: "invitation" | "recovery";
  name: string;
  nickname: string;
  email: string;
  requires_totp: boolean;
  expires_at: string;
};
export type PersonalSecurityOverview = {
  enabled: boolean;
  credential: { id: number; created_at: string; last_used_at: string | null } | null;
  recovery_codes_remaining: number;
};
export type SecurityOverview = PersonalSecurityOverview & {
  version: number;
  can_manage_policy: boolean;
  staffs_meta: DataTableMeta;
  audits_meta: DataTableMeta;
  staffs: {
    id: number;
    name: string;
    nickname: string;
    email: string | null;
    status: string;
    credential_count: number;
    invitation_status: "pending" | "completed" | null;
  }[];
  audits: {
    id: number;
    action: string;
    actor_name: string | null;
    target_name: string | null;
    reason: string | null;
    created_at: string;
  }[];
};

const SECURITY_AUDIT_ACTION_LABELS: Record<string, string> = {
  login_verified: "로그인 인증",
  authenticator_registered: "인증 앱 등록",
  policy_enabled: "전체 2단계 인증 사용",
  policy_disabled: "전체 2단계 인증 해제",
  recovery_code_used: "복구 코드 사용",
  recovery_codes_regenerated: "복구 코드 재발급",
  recovery_email_requested: "재등록 메일 발송 요청",
  recovery_email_console: "재등록 메일 발송 요청 (운영 복구)",
  credential_registered: "이전 인증수단 등록",
  credential_deleted: "이전 인증수단 삭제",
  credentials_recovered: "이전 인증수단 복구",
  enrollment_grant_issued: "이전 등록 코드 발급",
};

export function securityAuditActionLabel(action: string): string {
  return Object.hasOwn(SECURITY_AUDIT_ACTION_LABELS, action) ? SECURITY_AUDIT_ACTION_LABELS[action] : "기타 보안 변경";
}

export function isLoginChallenge(data: unknown): data is LoginChallenge {
  return (
    typeof data === "object" && data !== null && "two_factor_required" in data && data.two_factor_required === true
  );
}

export function isStaffLoginResponse(data: unknown): data is StaffLoginResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "staff" in data &&
    !!data.staff &&
    "session" in data &&
    !!data.session &&
    !isLoginChallenge(data)
  );
}

export function securityError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "error" in error) {
    const detail = error.error as { message?: string; details?: { errors?: Record<string, string[]> } };
    return Object.values(detail.details?.errors ?? {}).flat()[0] ?? detail.message ?? "요청을 처리하지 못했습니다.";
  }
  return "요청을 처리하지 못했습니다.";
}

export async function securityPost<T>(path: string, payload: object): Promise<T> {
  const response = await api.post<T>(path, payload, undefined, { skipUnauthorizedHandler: path.startsWith("/auth/") });
  if (!response.success) throw new SecurityRequestError(securityError(response), response.error.details);
  return response.data;
}

class SecurityRequestError extends Error {
  readonly fields: Record<string, string>;

  constructor(message: string, details: unknown) {
    super(message);
    this.name = "SecurityRequestError";
    const errors = typeof details === "object" && details !== null && "errors" in details ? details.errors : null;
    this.fields = Object.fromEntries(
      typeof errors === "object" && errors !== null
        ? Object.entries(errors).flatMap(([field, value]) => {
            const message = Array.isArray(value) ? value[0] : value;
            return typeof message === "string" ? [[field, message]] : [];
          })
        : [],
    );
  }
}

export function securityFieldError(error: unknown, field: string): string | null {
  return error instanceof SecurityRequestError ? (error.fields[field] ?? null) : null;
}

export function assertActiveChallenge(expiresAt: string) {
  if (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now())
    throw new Error("인증 시간이 만료되었습니다. 처음부터 다시 진행해 주세요.");
}
