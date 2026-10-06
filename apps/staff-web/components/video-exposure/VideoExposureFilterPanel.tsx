"use client";

import type { ComponentProps } from "react";
import { ExposureFilterPanel } from "@/components/common/exposure/ExposureFilterPanel";

export type { ExposureFilters as VideoFilters } from "@/components/common/exposure/ExposureFilterPanel";

export function VideoExposureFilterPanel(
  props: Omit<ComponentProps<typeof ExposureFilterPanel>, "searchId" | "searchPlaceholder">,
) {
  return (
    <ExposureFilterPanel
      {...props}
      searchId="video-exposure-search"
      searchPlaceholder="동영상 ID, 제목, 병의원명, 담당자 검색"
    />
  );
}
