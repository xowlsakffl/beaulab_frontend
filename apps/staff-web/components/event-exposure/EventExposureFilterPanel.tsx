"use client";

import type { ComponentProps } from "react";
import { ExposureFilterPanel } from "@/components/common/exposure/ExposureFilterPanel";

export type { ExposureFilters as EventFilters } from "@/components/common/exposure/ExposureFilterPanel";

export function EventExposureFilterPanel(
  props: Omit<ComponentProps<typeof ExposureFilterPanel>, "searchId" | "searchPlaceholder">,
) {
  return (
    <ExposureFilterPanel
      {...props}
      searchId="event-exposure-search"
      searchPlaceholder="이벤트 ID, 이벤트명, 병의원명, 담당자 검색"
    />
  );
}
