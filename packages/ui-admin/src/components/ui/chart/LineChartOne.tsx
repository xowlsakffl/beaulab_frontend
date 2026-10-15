"use client";

import { ApexChart as ReactApexChart } from "./ApexChart";
import type { ApexOptions } from "apexcharts";
import { buildChartTooltip, CHART_TOOLTIP_STYLES } from "./chartTooltip";

type LineChartOneProps = {
  chartType?: "area" | "line";
  categories: string[];
  tooltipLabels?: string[];
  height?: number | string;
  colors?: string[];
  valueFormatter?: (value: number) => string;
  axisValueFormatter?: (value: number) => string;
  yAxisStepSize?: number;
  yAxisMax?: number;
  xAxisTickAmount?: number;
  sharedTooltip?: boolean;
} & (
  | { values: number[]; name: string; series?: never }
  | { series: { name: string; data: number[] }[]; values?: never; name?: never }
);

export function LineChartOne({
  chartType = "area",
  categories,
  tooltipLabels,
  values,
  name,
  series,
  height = 310,
  colors = ["#F580AB"],
  valueFormatter = (value) => `${value.toLocaleString("ko-KR")}명`,
  axisValueFormatter = (value) => Math.round(value).toLocaleString("ko-KR"),
  yAxisStepSize,
  yAxisMax,
  xAxisTickAmount = 6,
  sharedTooltip = false,
}: LineChartOneProps) {
  const chartSeries = series !== undefined ? series : [{ name, data: values }];
  const options: ApexOptions = {
    chart: {
      type: chartType,
      height,
      width: "100%",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: false },
      fontFamily: "inherit",
      parentHeightOffset: 0,
    },
    colors,
    dataLabels: { enabled: false },
    stroke: { curve: "straight", width: 2 },
    fill:
      chartType === "area"
        ? { type: "gradient", gradient: { type: "vertical", opacityFrom: 0.55, opacityTo: 0, stops: [0, 100] } }
        : { type: "solid", opacity: 1 },
    markers: { size: categories.length === 1 ? 4 : 0, strokeColors: "#fff", strokeWidth: 2, hover: { size: 6 } },
    grid: {
      borderColor: "#F2F4F7",
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    xaxis: {
      type: "category",
      categories,
      tickAmount: Math.max(1, Math.min(xAxisTickAmount, categories.length - 1)),
      labels: { rotate: 0, hideOverlappingLabels: true },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      max: yAxisMax,
      stepSize: yAxisStepSize,
      forceNiceScale: yAxisStepSize === undefined,
      decimalsInFloat: 0,
      labels: {
        style: { fontSize: "12px", colors: ["#6B7280"] },
        formatter: axisValueFormatter,
      },
    },
    tooltip: {
      shared: true,
      intersect: false,
      ...(sharedTooltip
        ? {
            custom: ({ dataPointIndex }: { dataPointIndex: number }) =>
              chartSeries
                .map((item, index) => {
                  const value = item.data[dataPointIndex];
                  if (value == null) return "";
                  const label = tooltipLabels?.[dataPointIndex] ?? categories[dataPointIndex];
                  return buildChartTooltip({
                    color: colors[index % colors.length] ?? "#F580AB",
                    label: `${label ? `${label} · ` : ""}${item.name}`,
                    value: valueFormatter(value),
                  });
                })
                .join(""),
          }
        : {}),
      x: {
        formatter: (_, context) => tooltipLabels?.[context.dataPointIndex] ?? categories[context.dataPointIndex] ?? "",
      },
      y: { formatter: valueFormatter },
    },
    legend: { show: false, position: "top", horizontalAlign: "left" },
  };
  return (
    <div
      className={`max-w-full min-w-0 ${sharedTooltip ? "tailadmin-chart-with-static-tooltip" : ""}`}
      style={{ height }}
    >
      {sharedTooltip ? <style>{CHART_TOOLTIP_STYLES}</style> : null}
      <ReactApexChart options={options} series={chartSeries} type={chartType} height={height} width="100%" />
    </div>
  );
}
