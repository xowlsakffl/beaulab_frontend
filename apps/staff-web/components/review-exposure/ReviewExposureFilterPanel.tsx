"use client";

import type { ComponentProps } from "react";
import { ExposureFilterPanel } from "@/components/common/exposure/ExposureFilterPanel";

export type { ExposureFilters as ReviewFilters } from "@/components/common/exposure/ExposureFilterPanel";

export function ReviewExposureFilterPanel(
  props: Omit<ComponentProps<typeof ExposureFilterPanel>, "searchId" | "searchPlaceholder">,
) {
  return (
    <ExposureFilterPanel
      {...props}
      searchId="review-exposure-search"
      searchPlaceholder="후기 ID, 제목, 병의원명, 담당자 검색"
    />
  );
}
