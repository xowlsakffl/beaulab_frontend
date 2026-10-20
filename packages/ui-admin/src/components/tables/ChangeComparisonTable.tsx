"use client";

import { useState } from "react";
import { DataTable } from "./DataTable";
import { MediaPreviewModal, type MediaPreviewState } from "../ui/media/MediaPreviewModal";

export type ChangeComparisonValue = {
  text: string;
  media: { id: number; url: string; name: string; isImage: boolean }[];
};
export type ChangeComparisonRow = {
  key: string;
  label: string;
  before: ChangeComparisonValue;
  after: ChangeComparisonValue;
};

export function ChangeComparisonTable({ rows }: { rows: ChangeComparisonRow[] }) {
  const [preview, setPreview] = useState<MediaPreviewState | null>(null);
  const value = (item: ChangeComparisonValue) =>
    item.media.length ? (
      <div className="flex flex-wrap gap-2">
        {item.media.map((media, index) =>
          media.isImage ? (
            <button
              key={media.id}
              type="button"
              className="overflow-hidden rounded border border-gray-200 text-xs text-gray-600 hover:border-gray-400"
              title={media.name}
              aria-label={`${media.name} 미리보기`}
              onClick={() => {
                const items = item.media.map((file) => ({ url: file.url, title: file.name, isImage: file.isImage }));
                setPreview({ ...items[index], items, index });
              }}
            >
              <img src={media.url} alt={media.name} className="size-20 object-cover" />
            </button>
          ) : (
            <a
              key={media.id}
              href={media.url}
              target="_blank"
              rel="noopener noreferrer"
              title={media.name}
              className="max-w-full truncate text-xs text-gray-700 underline underline-offset-2 hover:text-brand-500"
            >
              {media.name}
            </a>
          ),
        )}
      </div>
    ) : (
      <span className="break-words whitespace-pre-wrap">{item.text || "-"}</span>
    );
  return (
    <>
      <DataTable
        variant="embedded"
        stickyHeader={false}
        hideFooterSummary
        tableClassName="w-full table-fixed"
        rows={rows}
        getRowKey={(row) => row.key}
        columns={[
          {
            key: "label",
            header: "항목",
            headerClassName: "w-[20%] px-3 text-left",
            cellClassName: "px-3 text-xs font-medium text-gray-700",
            render: (row) => row.label,
          },
          {
            key: "before",
            header: "변경 전",
            headerClassName: "w-[40%] px-3 text-left",
            cellClassName: "px-3 text-xs text-gray-600",
            render: (row) => value(row.before),
          },
          {
            key: "after",
            header: "요청 내용",
            headerClassName: "w-[40%] px-3 text-left",
            cellClassName: "px-3 text-xs text-gray-800",
            render: (row) => value(row.after),
          },
        ]}
      />
      <MediaPreviewModal preview={preview} onChange={setPreview} onClose={() => setPreview(null)} />
    </>
  );
}
