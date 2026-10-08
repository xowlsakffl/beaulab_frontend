import type { DataTableMeta } from "@beaulab/ui-admin";

export const SCOPES = [
  { value: "REVIEW", label: "후기" },
  { value: "TALK", label: "토크" },
  { value: "EVALUATION", label: "평가" },
  { value: "COMMENT", label: "댓글·답글" },
  { value: "NICKNAME", label: "닉네임" },
] as const;
export type Scope = (typeof SCOPES)[number]["value"];
export const MODES = [
  { value: "CONTAINS", label: "포함하면 차단" },
  { value: "STANDALONE", label: "단독 사용만 차단" },
];
export const STATUSES = [
  { value: "ACTIVE", label: "사용" },
  { value: "INACTIVE", label: "미사용" },
];
export type WordSettings = {
  scopes: Scope[];
  matching_mode: "CONTAINS" | "STANDALONE";
  detect_variants: boolean;
  status: "ACTIVE" | "INACTIVE";
  exceptions: string[];
};
export type WordRow = WordSettings & { id: number; word: string; lock_version: number; updated_at: string };
export type WordQuery = { q: string; scopes: string[]; statuses: string[]; page: number };
export type WordMeta = DataTableMeta & { can_manage: boolean };
export type WordAnalysis = {
  new_count: number;
  duplicate_count: number;
  invalid_count: number;
  items: { word: string; state: "NEW" | "DUPLICATE" | "INVALID"; error: string | null }[];
};
export type WordMutation =
  | { operation: "enable" | "disable" | "delete"; items: Pick<WordRow, "id" | "lock_version">[] }
  | (WordSettings & { operation: "edit"; word: string; items: Pick<WordRow, "id" | "lock_version">[] });
export type CheckResult = {
  allowed: boolean;
  active_rule_count: number;
  matches: { rule_id: number; word: string; expression: string }[];
};
