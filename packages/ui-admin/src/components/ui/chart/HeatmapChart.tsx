"use client";

import type { ApexOptions } from "apexcharts";
import { ApexChart } from "./ApexChart";
import { buildChartTooltip, CHART_TOOLTIP_STYLES } from "./chartTooltip";

type HeatmapSeries = { name: string; data: { x: string; y: number }[] };

export function HeatmapChart({
  series,
  colors,
  height = 280,
  categoryLabelFormatter,
  tooltipLabelFormatter = (row, category) => `${row} ${category}`,
  valueFormatter = (value) => value.toLocaleString("ko-KR"),
}: {
  series: HeatmapSeries[];
  colors: readonly [string, string, string, string, string];
  height?: number;
  categoryLabelFormatter?: (value: string) => string;
  tooltipLabelFormatter?: (row: string, category: string) => string;
  valueFormatter?: (value: number) => string;
}) {
  const maximum = Math.max(0, ...series.flatMap((item) => item.data.map((point) => point.y)));
  const boundaries = [
    0,
    Math.ceil(maximum * 0.3) - 1,
    Math.ceil(maximum * 0.55) - 1,
    Math.ceil(maximum * 0.8) - 1,
    maximum,
  ];
  const ranges = boundaries
    .map((to, index) => ({
      from: index === 0 ? 0 : Math.max(1, boundaries[index - 1] + 1),
      to,
      color: colors[index],
    }))
    .filter((range) => range.to >= range.from);
  const options: ApexOptions = {
    chart: {
      type: "heatmap",
      toolbar: { show: false },
      animations: { enabled: false },
      fontFamily: "inherit",
      parentHeightOffset: 0,
    },
    plotOptions: {
      heatmap: { radius: 3, enableShades: false, colorScale: { ranges } },
    },
    dataLabels: { enabled: false },
    stroke: { width: 2, colors: ["#ffffff"] },
    xaxis: {
      type: "category",
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
      labels: {
        rotate: 0,
        formatter: categoryLabelFormatter,
        style: { fontSize: "11px", colors: "#667085" },
      },
    },
    yaxis: {
      labels: {
        minWidth: 14,
        maxWidth: 24,
        offsetX: -2,
        style: { fontSize: "12px", colors: "#667085" },
      },
    },
    legend: { show: false },
    grid: { show: false, padding: { top: 8, right: 4, bottom: 0, left: 0 } },
    states: { hover: { filter: { type: "none" } }, active: { filter: { type: "none" } } },
    tooltip: {
      shared: false,
      intersect: true,
      followCursor: true,
      custom: ({ seriesIndex, dataPointIndex }) => {
        const row = series[seriesIndex];
        const point = row?.data[dataPointIndex];
        if (!point) return "";
        return buildChartTooltip({
          color: ranges.find((range) => point.y >= range.from && point.y <= range.to)?.color ?? colors[0],
          label: tooltipLabelFormatter(row.name, point.x),
          value: valueFormatter(point.y),
        });
      },
    },
  };

  return (
    <div className="tailadmin-chart-with-static-tooltip max-w-full min-w-0">
      <style>{CHART_TOOLTIP_STYLES}</style>
      <ApexChart type="heatmap" options={options} series={series} height={height} width="100%" />
    </div>
  );
}
