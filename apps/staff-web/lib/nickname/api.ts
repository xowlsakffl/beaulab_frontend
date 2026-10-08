import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { apiErrorMessage } from "@/lib/common/exposure";
import type { WordAnalysis, WordMeta, WordMutation, WordQuery, WordRow, WordType } from "./types";

export async function fetchWords(query: WordQuery, signal: AbortSignal) {
  const response = await api.get<WordRow[]>(
    "/nickname-words",
    { ...query, q: query.q || undefined, status: query.status || undefined },
    { signal },
  );
  if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
  return { rows: response.data, meta: response.meta as WordMeta | null };
}
export async function analyzeWords(type: WordType, text: string, signal: AbortSignal) {
  const response = await api.post<WordAnalysis>("/nickname-words/validate", { type, text }, undefined, { signal });
  if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
  return response.data;
}
export async function createWords(type: WordType, text: string) {
  const response = await api.post<{ created: number; skipped: number }>("/nickname-words", { type, text });
  if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
  return response.data;
}
export async function mutateWords(data: WordMutation) {
  const response = await api.put("/nickname-words", data);
  if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
}
export async function fetchNicknamePreview(signal: AbortSignal) {
  const response = await api.get<{ samples: string[] }>("/nickname-words/preview", {}, { signal });
  if (!isApiSuccess(response)) throw new Error(apiErrorMessage(response.error));
  return response.data.samples;
}
export const nicknameError = (error: unknown) =>
  error instanceof Error ? error.message : "요청을 처리하지 못했습니다.";
