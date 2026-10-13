"use client";

import React from "react";

export function useListFilterDraft<T extends { q: string }>(applied: T) {
  const [draft, setDraft] = React.useState(applied);
  const previous = React.useRef(applied);
  React.useEffect(() => {
    if (JSON.stringify(previous.current) === JSON.stringify(applied)) return;
    const searchChanged = previous.current.q !== applied.q;
    previous.current = applied;
    // 선택 필터·페이지 이동은 아직 제출하지 않은 검색어를 지우지 않는다.
    setDraft((current) => ({ ...applied, q: searchChanged ? applied.q : current.q }));
  }, [applied]);
  return [draft, setDraft] as const;
}
