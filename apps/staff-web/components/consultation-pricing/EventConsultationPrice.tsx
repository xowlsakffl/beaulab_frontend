"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import type { PricingPreview } from "@/lib/consultation-pricing/types";

export function EventConsultationPrice({
  categoryId,
  eventPrice,
  onResolved,
}: {
  categoryId: number | null;
  eventPrice: number;
  onResolved: (price: string) => void;
}) {
  const [result, setResult] = React.useState<{
    key: string;
    value: PricingPreview | null;
    error: string | null;
  } | null>(null);
  const resolvedRef = React.useRef(onResolved);
  React.useEffect(() => {
    resolvedRef.current = onResolved;
  }, [onResolved]);
  const key = `${categoryId}:${eventPrice}`;
  React.useEffect(() => {
    const controller = new AbortController();
    resolvedRef.current("");
    if (!categoryId || !eventPrice) return () => controller.abort();
    const timer = setTimeout(() => {
      api
        .get<PricingPreview>(
          "/consultation-pricing/preview",
          { category_id: categoryId, event_price: eventPrice },
          { signal: controller.signal },
        )
        .then((response) => {
          if (controller.signal.aborted) return;
          if (!isApiSuccess(response)) throw new Error(response.error.message);
          setResult({ key, value: response.data, error: null });
          resolvedRef.current(String(response.data.price));
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setResult({ key, value: null, error: e instanceof Error ? e.message : "단가를 불러오지 못했습니다." });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [categoryId, eventPrice, key]);
  const current = result?.key === key ? result : null;
  return (
    <div className="space-y-1 py-2" aria-live="polite">
      <p className="text-sm font-semibold text-gray-900">
        {current?.value ? `${current.value.price.toLocaleString()} P` : "-"}
      </p>
      <p className={`text-xs ${current?.error ? "text-error-500" : "text-gray-500"}`}>
        {current?.error ??
          (current?.value
            ? `${current.value.category_name} · ${current.value.mode === "DEFAULT" ? "기본값" : "카테고리값"} 적용`
            : categoryId && eventPrice
              ? "단가 확인 중"
              : "대표 카테고리와 이벤트 가격을 선택해 주세요.")}
      </p>
    </div>
  );
}
