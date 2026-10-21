"use client";

import { useId } from "react";
import TextArea from "../../form/input/TextArea";
import Label from "../../form/Label";

export function ReviewRequestSummary({ reason }: { reason?: string | null }) {
  const reasonId = useId();
  if (!reason) return null;
  return (
    <div>
      <Label htmlFor={reasonId} className="mb-2 text-xs font-semibold text-gray-600">
        반려 사유
      </Label>
      <TextArea
        id={reasonId}
        value={reason}
        readOnly
        autoResize
        rows={3}
        className="block resize-none border-gray-200 bg-gray-50 px-3 py-2.5 text-[13px] leading-6 text-gray-700"
      />
    </div>
  );
}
