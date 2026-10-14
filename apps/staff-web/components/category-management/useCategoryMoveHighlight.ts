"use client";

import React from "react";

export function useCategoryMoveHighlight() {
  const [highlight, setHighlight] = React.useState<{ id: number | null }>({ id: null });
  const highlightMove = React.useCallback((id: number | null) => setHighlight({ id }), []);

  React.useEffect(() => {
    if (highlight.id === null) return;
    const timer = window.setTimeout(() => setHighlight({ id: null }), 2600);
    return () => window.clearTimeout(timer);
  }, [highlight]);

  return [highlight.id, highlightMove] as const;
}
