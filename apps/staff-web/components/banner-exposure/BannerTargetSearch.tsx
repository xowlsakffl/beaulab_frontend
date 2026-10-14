"use client";

import type { ComponentProps } from "react";
import { ExposureTargetSearch } from "@/components/common/exposure/ExposureTargetSearch";
import { BANNER_API, type Placement } from "@/lib/banner-exposure/types";

export function BannerTargetSearch({
  placement,
  ...props
}: Omit<ComponentProps<typeof ExposureTargetSearch>, "endpoint" | "scope"> & { placement: Placement }) {
  return <ExposureTargetSearch {...props} endpoint={`${BANNER_API}/targets`} scope={{ placement }} />;
}
