import { isApiSuccess, type ApiError } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { apiErrorMessage } from "@/lib/common/exposure";
import type {
  CheckResult,
  Scope,
  WordAnalysis,
  WordMeta,
  WordMutation,
  WordQuery,
  WordRow,
  WordSettings,
} from "./types";

export class HarmfulWordError extends Error {
  fields: Record<string, string> = {};
  constructor(error: ApiError) {
    super(apiErrorMessage(error));
    const details = error.details;
    if (
      details &&
      typeof details === "object" &&
      "errors" in details &&
      details.errors &&
      typeof details.errors === "object"
    ) {
      for (const [field, messages] of Object.entries(details.errors)) {
        if (Array.isArray(messages) && typeof messages[0] === "string") this.fields[field] = messages[0];
      }
    }
  }
}
export const errorMessage = (reason: unknown) =>
  reason instanceof Error ? reason.message : "요청을 처리하지 못했습니다.";
export async function fetchWords(query: WordQuery, signal: AbortSignal) {
  const response = await api.get<WordRow[]>(
    "/harmful-words",
    { q: query.q || undefined, page: query.page, "scopes[]": query.scopes, "statuses[]": query.statuses },
    { signal },
  );
  if (!isApiSuccess(response)) throw new HarmfulWordError(response.error);
  return { rows: response.data, meta: response.meta as WordMeta | null };
}
export async function analyzeWords(text: string, signal: AbortSignal) {
  const response = await api.post<WordAnalysis>("/harmful-words/validate", { text }, undefined, { signal });
  if (!isApiSuccess(response)) throw new HarmfulWordError(response.error);
  return response.data;
}
export async function createWords(data: WordSettings & { text: string }) {
  const response = await api.post<{ created: number; skipped: number }>("/harmful-words", data);
  if (!isApiSuccess(response)) throw new HarmfulWordError(response.error);
  return response.data;
}
export async function mutateWords(data: WordMutation) {
  const response = await api.put("/harmful-words", data);
  if (!isApiSuccess(response)) throw new HarmfulWordError(response.error);
}
export async function checkSentence(scope: Scope, text: string, signal: AbortSignal) {
  const response = await api.post<CheckResult>("/harmful-words/check", { scope, text }, undefined, { signal });
  if (!isApiSuccess(response)) throw new HarmfulWordError(response.error);
  return response.data;
}
