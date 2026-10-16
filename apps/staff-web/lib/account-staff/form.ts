import type { StaffRow } from "./types";
export type StaffForm = {
  version: number;
  name: string;
  nickname: string;
  department: string;
  job_title: string;
  phone: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: string;
  status: string;
  permissions: string[];
  updated_at: string;
};
export const EMPTY_STAFF_FORM: StaffForm = {
  version: 0,
  name: "",
  nickname: "",
  department: "",
  job_title: "",
  phone: "",
  email: "",
  password: "",
  password_confirmation: "",
  role: "beaulab.staff",
  status: "ACTIVE",
  permissions: [],
  updated_at: "",
};
export function staffFormFromRow(row: StaffRow): StaffForm {
  return {
    ...EMPTY_STAFF_FORM,
    ...row,
    email: row.email ?? "",
    phone: row.phone ?? "",
    department: row.department ?? "",
    job_title: row.job_title ?? "",
    role: row.role ?? "beaulab.staff",
    permissions: row.permissions ?? [],
  };
}
export function validateStaffForm(form: StaffForm, editing: boolean): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "이름을 입력해 주세요.";
  if (!editing && !/^[a-zA-Z0-9_.-]{3,50}$/.test(form.nickname))
    errors.nickname = "아이디는 영문·숫자·밑줄·점·하이픈으로 3~50자 입력해 주세요.";
  const phone = form.phone.replace(/[\s()-]/g, "");
  if (phone && !/^0\d{8,10}$/.test(phone)) errors.phone = "전화번호를 확인해 주세요.";
  if (editing && (form.password || form.password_confirmation)) {
    const passwordError = staffPasswordError(form.password);
    if (passwordError) errors.password = passwordError;
    if (form.password !== form.password_confirmation) errors.password_confirmation = "비밀번호가 일치하지 않습니다.";
  }
  const email = form.email.trim();
  if (!email) errors.email = "이메일을 입력해 주세요.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "이메일을 확인해 주세요.";
  return errors;
}
export function staffPasswordError(password: string): string | null {
  return password.length < 12 || password.length > 72 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)
    ? "비밀번호는 영문·숫자를 포함해 12~72자로 입력해 주세요."
    : null;
}
export function staffPayload(form: StaffForm, editing: boolean, canManage: boolean) {
  const base = {
    name: form.name.trim(),
    department: form.department.trim() || null,
    job_title: form.job_title.trim() || null,
    phone: form.phone.replace(/[\s()-]/g, "") || null,
    email: form.email.trim(),
    role: form.role,
    ...(editing && form.password ? { password: form.password, password_confirmation: form.password_confirmation } : {}),
  };
  return editing
    ? {
        ...base,
        status: form.status,
        updated_at: form.updated_at,
        version: form.version,
        ...(canManage ? { permissions: form.permissions } : {}),
      }
    : { ...base, nickname: form.nickname };
}
