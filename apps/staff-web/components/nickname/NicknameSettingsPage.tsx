"use client";

import React from "react";
import { Shuffle } from "@beaulab/ui-admin";
import { ListBoard } from "@/components/common/ListBoard";
import { fetchNicknamePreview, nicknameError } from "@/lib/nickname/api";
import { NicknameWordPanel } from "./NicknameWordPanel";

export function NicknameSettingsPage() {
  const [samples, setSamples] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [revision, setRevision] = React.useState(0);
  const refresh = React.useCallback(() => setRevision((value) => value + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchNicknamePreview(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSamples(data);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setSamples([]);
          setError(nicknameError(reason));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  return (
    <ListBoard>
      <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-200 px-5 py-4">
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-medium text-gray-700">닉네임 미리보기</span>
          <button
            type="button"
            title="다른 조합 보기"
            aria-label="다른 닉네임 조합 보기"
            disabled={loading}
            onClick={refresh}
            className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
          >
            <Shuffle className="size-4" />
          </button>
        </div>
        <div aria-live="polite" className="flex min-w-0 flex-wrap gap-2">
          {error ? (
            <p role="alert" className="text-sm text-error-500">
              {error}
            </p>
          ) : (
            samples.map((sample) => (
              <span
                key={sample}
                className={`max-w-full rounded bg-brand-50 px-2.5 py-1 text-sm break-all text-brand-600 ${loading ? "opacity-50" : ""}`}
              >
                {sample}
              </span>
            ))
          )}
          {loading && !samples.length && <span className="text-sm text-gray-400">불러오는 중...</span>}
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 divide-y divide-gray-200 xl:grid-cols-2 xl:divide-x xl:divide-y-0">
        <NicknameWordPanel type="ADJECTIVE" onChanged={refresh} />
        <NicknameWordPanel type="NOUN" onChanged={refresh} />
      </div>
    </ListBoard>
  );
}
