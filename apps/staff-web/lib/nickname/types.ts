import type { DataTableMeta } from "@beaulab/ui-admin";

export type WordType = "ADJECTIVE" | "NOUN";
export type WordRow = {
  id: number;
  type: WordType;
  word: string;
  status: "ACTIVE" | "INACTIVE";
  lock_version: number;
  created_at: string;
};
export type WordQuery = { type: WordType; q: string; status: string; page: number };
export type WordMeta = DataTableMeta & { word_count: number; active_count: number; can_manage: boolean };
export type WordAnalysis = {
  items: { word: string; state: "NEW" | "DUPLICATE" | "INVALID"; error: string | null }[];
  new_count: number;
  duplicate_count: number;
  invalid_count: number;
};
export type WordMutation = {
  type: WordType;
  operation: "edit" | "enable" | "disable" | "delete";
  items: Pick<WordRow, "id" | "lock_version">[];
  word?: string;
};
export const wordLabels: Record<WordType, string> = { ADJECTIVE: "형용사", NOUN: "명사" };
