"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { FormCheckbox, Label, SpinnerBlock } from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";

export function EventTopicPicker({
  value,
  onChange,
  validationError,
}: {
  value: number[];
  onChange: (ids: number[]) => void;
  validationError?: string;
}) {
  const [items, setItems] = React.useState<{ id: number; name: string; group_code: string | null }[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ items: NonNullable<typeof items> }>("/category-topics/selector", undefined, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        setItems(response.data.items);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(reason instanceof Error ? reason.message : "앱 메뉴를 불러오지 못했습니다.");
      });
    return () => controller.abort();
  }, []);
  return (
    <div className="space-y-3" data-field-target="topic_ids" tabIndex={-1}>
      <Label>표시할 앱 메뉴</Label>
      <ActionErrorBanner message={validationError || error} />
      {!items && !error ? (
        <SpinnerBlock label="분류 불러오는 중" />
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          {items?.map((item) => (
            <FormCheckbox
              key={item.id}
              size="sm"
              label={item.name}
              labelClassName="text-xs text-gray-700"
              checked={value.includes(item.id)}
              onChange={(checked) => onChange(checked ? [...value, item.id] : value.filter((id) => id !== item.id))}
            />
          ))}
          {items?.length === 0 && <p className="text-xs text-gray-400">등록된 앱 메뉴가 없습니다.</p>}
        </div>
      )}
    </div>
  );
}
