"use client";

import React from "react";

export function useImmediateListFilters<T>(draft: T, applied: T, onApply: (next: T) => void, valid = true) {
  const applyRef = React.useRef(onApply);
  React.useLayoutEffect(() => {
    applyRef.current = onApply;
  }, [onApply]);

  const changed = JSON.stringify(draft) !== JSON.stringify(applied);
  React.useEffect(() => {
    // URL 복원과 초기화는 draft/applied가 함께 바뀌므로 현재 페이지를 유지한다.
    if (changed && valid) applyRef.current(draft);
  }, [changed, draft, valid]);
}

export function isValidFilterRange(min: string, max: string) {
  return (
    (min === "" || (Number.isFinite(Number(min)) && Number(min) >= 0)) &&
    (max === "" || (Number.isFinite(Number(max)) && Number(max) >= 0)) &&
    (min === "" || max === "" || Number(min) <= Number(max))
  );
}
