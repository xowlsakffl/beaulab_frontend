import type { ApiError, StaffProfile } from "@beaulab/types";

export type MyStaffProfile = StaffProfile & { version: number };
export type MyProfileResponse = { profile: MyStaffProfile; roles: string[]; permissions: string[] };

export function profileFieldErrors(error: ApiError): Record<string, string> {
  const details = error.details;
  if (!details || typeof details !== "object" || !("errors" in details)) return {};
  const errors = details.errors;
  if (!errors || typeof errors !== "object") return {};
  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, value]) => {
      const message = Array.isArray(value) ? value[0] : value;
      return typeof message === "string" ? [[field, message]] : [];
    }),
  );
}
