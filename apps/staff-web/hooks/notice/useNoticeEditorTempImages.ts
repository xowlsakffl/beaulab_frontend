"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import { extractTempNoticeEditorImageUrls } from "@/lib/notice/form";

type UploadResponse = { url?: string | null; is_temporary?: boolean };

export function useNoticeEditorTempImages() {
  const owned = React.useRef(new Set<string>());
  const mounted = React.useRef(false);
  const pendingSave = React.useRef<Set<string> | null>(null);
  const uncertainSave = React.useRef(new Set<string>());
  const uploading = React.useRef(0);
  const [isUploading, setIsUploading] = React.useState(false);

  const cleanup = React.useCallback(async (urls: string[]) => {
    const targets = urls.filter((url) => owned.current.has(url) && !uncertainSave.current.has(url));
    if (!targets.length) return;
    try {
      const response = await api.raw("/notices/editor-images", { method: "DELETE", body: { urls: targets } });
      if (isApiSuccess(response)) targets.forEach((url) => owned.current.delete(url));
    } catch {
      // Failed cleanup remains tracked; server expiry handles abandoned temporary files.
    }
  }, []);

  React.useEffect(() => {
    const tracked = owned.current;
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Navigation does not prove that an in-flight save was rejected.
      void cleanup([...tracked].filter((url) => !pendingSave.current?.has(url)));
    };
  }, [cleanup]);

  const uploadImage = React.useCallback(
    async (file: File, noticeId?: number | null) => {
      if (!mounted.current || pendingSave.current) throw new Error("현재 이미지를 업로드할 수 없습니다.");
      uploading.current += 1;
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("image", file);
        if (noticeId && Number.isSafeInteger(noticeId) && noticeId > 0) formData.append("notice_id", String(noticeId));
        const response = await api.post<UploadResponse>("/notices/editor-images", formData);
        if (!isApiSuccess(response)) throw new Error(response.error.message || "에디터 이미지 업로드에 실패했습니다.");
        const url = response.data.url?.trim();
        if (!url) throw new Error("에디터 이미지 업로드 URL이 비어 있습니다.");
        if (response.data.is_temporary) owned.current.add(url);
        if (!mounted.current) {
          if (response.data.is_temporary) await cleanup([url]);
          throw new Error("이미지 편집이 종료되었습니다.");
        }
        return { url };
      } finally {
        uploading.current -= 1;
        if (mounted.current) setIsUploading(uploading.current > 0);
      }
    },
    [cleanup],
  );

  const beginSave = React.useCallback((content: string) => {
    if (!mounted.current || uploading.current > 0 || pendingSave.current) return false;
    pendingSave.current = new Set(extractTempNoticeEditorImageUrls(content));
    return true;
  }, []);

  const finishSave = React.useCallback(
    (outcome: "saved" | "rejected" | "uncertain") => {
      if (outcome === "uncertain") pendingSave.current?.forEach((url) => uncertainSave.current.add(url));
      if (outcome === "saved") pendingSave.current?.forEach((url) => owned.current.delete(url));
      pendingSave.current = null;
      // Removed images are retained during editing so undo can restore them.
      if (outcome === "saved" || !mounted.current) void cleanup([...owned.current]);
    },
    [cleanup],
  );

  return { uploadImage, isUploading, beginSave, finishSave };
}
