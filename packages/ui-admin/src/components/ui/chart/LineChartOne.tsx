"use client";

import { ApexChart as ReactApexChart } from "./ApexChart";
import type { ApexOptions } from "apexcharts";

export function LineChartOne({
  categories,
  tooltipLabels,
  values,
  name,
  height = 310,
}: {
  categories: string[];
  tooltipLabels?: string[];
  values: number[];
  name: string;
  height?: number;
}) {
  const options: ApexOptions = {
    chart: {
      type: "line",
      height,
      width: "100%",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: false },
      fontFamily: "inherit",
    },
    colors: ["#465FFF", "#9CB9FF"],
    dataLabels: { enabled: false },
    stroke: { curve: "straight", width: 2 },
    fill: { type: "gradient", gradient: { opacityFrom: 0.55, opacityTo: 0 } },
    markers: { size: 0, strokeColors: "#fff", strokeWidth: 2, hover: { size: 6 } },
    grid: { xaxis: { lines: { show: false } }, yaxis: { lines: { show: true } } },
    xaxis: {
      type: "category",
      categories,
      tickAmount: Math.max(1, Math.min(6, categories.length - 1)),
      labels: { rotate: 0, hideOverlappingLabels: true },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      decimalsInFloat: 0,
      labels: {
        style: { fontSize: "12px", colors: ["#6B7280"] },
        formatter: (value) => Math.round(value).toLocaleString("ko-KR"),
      },
    },
    tooltip: {
      x: {
        formatter: (_, context) => tooltipLabels?.[context.dataPointIndex] ?? categories[context.dataPointIndex] ?? "",
      },
      y: { formatter: (value) => `${value.toLocaleString("ko-KR")}명` },
    },
    legend: { show: false, position: "top", horizontalAlign: "left" },
  };
  return (
    <div className="min-w-0" style={{ height }}>
      <ReactApexChart options={options} series={[{ name, data: values }]} type="area" height={height} width="100%" />
    </div>
  );
}
