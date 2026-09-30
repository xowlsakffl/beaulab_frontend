"use client";

import dynamic from "next/dynamic";
import type { Props } from "react-apexcharts";
import { SpinnerBlock } from "../spinner/Spinner";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => <SpinnerBlock className="h-full" label="차트를 불러오는 중" />,
});

export function ApexChart({ height = 300, ...props }: Props) {
  return (
    <div className="min-w-0" style={{ height }}>
      <ReactApexChart {...props} height={height} />
    </div>
  );
}
