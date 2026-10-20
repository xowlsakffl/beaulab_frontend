"use client";

import { ChangeComparisonTable, ReviewRequestSummary } from "@beaulab/ui-admin";
import { mediaUrl, type ProfileChangeRequest } from "@/lib/hospital-profile";

export function ProfileChangeComparison({ request }: { request: ProfileChangeRequest }) {
  return (
    <div className="space-y-4">
      {request.decision_reason && <ReviewRequestSummary reason={request.decision_reason} />}
      <ChangeComparisonTable
        rows={request.fields.map((field) => ({
          ...field,
          before: {
            text: field.before.text,
            media: field.before.media.map((item) => ({
              ...item,
              url: mediaUrl(item.path),
              isImage: item.mime_type.startsWith("image/"),
            })),
          },
          after: {
            text: field.after.text,
            media: field.after.media.map((item) => ({
              ...item,
              url: mediaUrl(item.path),
              isImage: item.mime_type.startsWith("image/"),
            })),
          },
        }))}
      />
    </div>
  );
}
