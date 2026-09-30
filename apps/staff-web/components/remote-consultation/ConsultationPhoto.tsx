"use client";

import React from "react";
import { Spinner, useGlobalAlert } from "@beaulab/ui-admin";
import { isApiSuccess } from "@beaulab/types";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import { resolveMediaAssetUrl } from "@/lib/common/media";
import { MediaPreviewModal, type MediaPreviewState } from "@/components/common/MediaPreviewModal";
import type { ConsultationDetail, ConsultationImage } from "@/lib/remote-consultation/types";

export function ConsultationPhoto({
  consultationId,
  image,
  title,
  className,
  allowPreview = true,
}: {
  consultationId: number;
  image: ConsultationImage;
  title: string;
  className: string;
  allowPreview?: boolean;
}) {
  const [url, setUrl] = React.useState(resolveMediaAssetUrl(image));
  const [pending, setPending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [preview, setPreview] = React.useState<MediaPreviewState | null>(null);
  const request = React.useRef<AbortController | null>(null);
  const retried = React.useRef(false);
  const { showAlert } = useGlobalAlert();

  React.useEffect(() => () => request.current?.abort(), []);

  const refresh = async (openPreview: boolean) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      // Re-authorize against the consultation instead of extending a signed URL locally.
      const response = await api.get<ConsultationDetail>(`/remote-consultations/${consultationId}`, undefined, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      const fresh = response.data.images.find((item) => item.id === image.id && item.collection === image.collection);
      const freshUrl = resolveMediaAssetUrl(fresh);
      if (!freshUrl) throw new Error("사진이 삭제되었거나 더 이상 조회할 수 없습니다.");
      retried.current = true;
      setUrl(freshUrl);
      setFailed(false);
      if (openPreview) setPreview({ url: freshUrl, title, isImage: true });
    } catch (error) {
      if (controller.signal.aborted || isApiRequestCanceledError(error)) return;
      setFailed(true);
      if (openPreview)
        showAlert({
          variant: "error",
          title: "사진 조회 실패",
          message: error instanceof Error ? error.message : "사진을 불러오지 못했습니다.",
        });
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  };

  const content = (
    <>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- private signed URLs must bypass the public optimizer
        <img
          src={url}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`h-full w-full ${allowPreview ? "object-contain" : "object-cover"}`}
          onError={() => {
            if (retried.current) {
              setFailed(true);
              return;
            }
            retried.current = true;
            setFailed(true);
            void refresh(false);
          }}
        />
      ) : (
        <span className="text-xs text-gray-500">조회 실패</span>
      )}
      {pending ? (
        <span
          className="absolute inset-0 flex items-center justify-center bg-white/70"
          role="status"
          aria-label="사진 불러오는 중"
        >
          <Spinner />
        </span>
      ) : null}
    </>
  );

  return (
    <>
      {allowPreview ? (
        <button
          type="button"
          disabled={pending}
          aria-label={`${title} 이미지 확대`}
          onClick={() => void refresh(true)}
          className={`relative flex items-center justify-center overflow-hidden transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand-500 ${className}`}
        >
          {content}
        </button>
      ) : (
        <div className={`relative flex items-center justify-center overflow-hidden ${className}`}>{content}</div>
      )}
      <MediaPreviewModal preview={preview} onChange={setPreview} onClose={() => setPreview(null)} />
    </>
  );
}
