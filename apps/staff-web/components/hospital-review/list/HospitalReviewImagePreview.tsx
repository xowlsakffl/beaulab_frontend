"use client";

import { resolveHospitalReviewMediaUrl, type HospitalReviewMediaAsset } from "@/lib/hospital-review/list";

export function HospitalReviewImagePreview({
  id,
  image,
  imageCount,
  compact = false,
  showCount = true,
}: {
  id: number;
  image: HospitalReviewMediaAsset | null;
  imageCount: number;
  compact?: boolean;
  showCount?: boolean;
}) {
  const imageUrl = resolveHospitalReviewMediaUrl(image, "thumb");
  const imageFrameClass = compact ? "size-12 shrink-0" : "h-[100px] w-full min-w-[84px] max-w-[100px] shrink-0";

  if (!imageUrl) {
    return (
      <div
        className={`${imageFrameClass} flex items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-gray-400`}
      >
        {showCount ? (imageCount > 0 ? `${imageCount}+` : "0") : "-"}
      </div>
    );
  }

  return (
    <div className={`${imageFrameClass} relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- image domains come from runtime API/storage configuration */}
      <img
        src={imageUrl}
        alt={`후기 ${id} 이미지`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      {showCount && imageCount > 0 ? (
        <span className="absolute right-0 bottom-0 rounded-tl-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-white">
          {imageCount}+
        </span>
      ) : null}
    </div>
  );
}
