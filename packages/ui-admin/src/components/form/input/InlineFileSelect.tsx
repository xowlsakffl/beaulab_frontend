"use client";

import React from "react";
import { Download, Eye, FileUp } from "../../../icons";

import { DeleteIconButton } from "../../ui/button/DeleteIconButton";
import { Button } from "../../ui/button/Button";

export type InlineFileSelectProps = {
  id?: string;
  name?: string;
  accept: string;
  fileName?: string | null;
  placeholder: string;
  helperText?: string;
  previewLabel?: string;
  previewFirst?: boolean;
  iconActions?: boolean;
  onDownload?: () => void;
  disabled?: boolean;
  readOnly?: boolean;
  error?: boolean;
  onChange: (file: File | null) => void | Promise<void>;
  onPreview?: () => void;
  onClear?: () => void;
};

export function InlineFileSelect({
  id,
  name,
  accept,
  fileName,
  placeholder,
  helperText,
  previewLabel = "원본보기",
  previewFirst = false,
  iconActions = false,
  onDownload,
  disabled = false,
  readOnly = false,
  error = false,
  onChange,
  onPreview,
  onClear,
}: InlineFileSelectProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const hasFile = Boolean(fileName);
  const selectButton = !readOnly ? (
    <Button
      type="button"
      variant="brand"
      size={iconActions ? "icon" : "sm"}
      className={iconActions ? "size-8" : "h-8 px-3 text-xs"}
      title="파일선택"
      aria-label="파일선택"
      disabled={disabled}
      onClick={() => inputRef.current?.click()}
    >
      {iconActions ? <FileUp className="size-4" /> : "파일선택"}
    </Button>
  ) : null;
  const previewButton =
    hasFile && onPreview ? (
      <Button
        type="button"
        variant="outline"
        size={iconActions ? "icon" : "sm"}
        className={iconActions ? "size-8" : "h-8 px-3 text-xs"}
        title={previewLabel}
        aria-label={previewLabel}
        disabled={disabled}
        onClick={onPreview}
      >
        {iconActions ? <Eye className="size-4" /> : previewLabel}
      </Button>
    ) : null;

  return (
    <div
      className={[
        "flex min-h-16 min-w-0 flex-wrap items-center gap-3 rounded-lg border px-3 py-2.5",
        error ? "border-error-500" : "border-gray-200",
        hasFile ? "bg-gray-50" : "bg-white",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || readOnly}
        onChange={async (event) => {
          const selectedFile = event.target.files?.[0] ?? null;
          event.currentTarget.value = "";
          await onChange(selectedFile);
        }}
      />

      <div className="min-w-48 flex-1">
        <p
          className={[
            "min-w-0 text-xs leading-5 break-words",
            hasFile ? "font-medium break-all text-gray-700" : "text-gray-500",
          ].join(" ")}
          title={fileName || undefined}
        >
          {fileName || placeholder}
        </p>
        {helperText ? <p className="mt-0.5 text-[11px] leading-4 text-gray-400">{helperText}</p> : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {previewFirst ? previewButton : selectButton}
        {previewFirst ? selectButton : previewButton}
        {hasFile && onDownload && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            title="다운로드"
            aria-label="다운로드"
            disabled={disabled}
            onClick={onDownload}
          >
            <Download className="size-4" />
          </Button>
        )}
        {hasFile && onClear && !readOnly ? (
          <DeleteIconButton
            type="button"
            disabled={disabled}
            onClick={onClear}
            title="파일 삭제"
            aria-label="파일 삭제"
          />
        ) : null}
      </div>
    </div>
  );
}

export default InlineFileSelect;
