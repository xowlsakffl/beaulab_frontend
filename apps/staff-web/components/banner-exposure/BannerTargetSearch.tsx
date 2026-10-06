"use client";

import type { ComponentProps } from "react";
import { ExposureTargetSearch } from "@/components/common/exposure/ExposureTargetSearch";
import { BANNER_API } from "@/lib/banner-exposure/types";

export function BannerTargetSearch(props: Omit<ComponentProps<typeof ExposureTargetSearch>, "endpoint" | "scope">) {
  return <ExposureTargetSearch {...props} endpoint={`${BANNER_API}/targets`} />;
}
