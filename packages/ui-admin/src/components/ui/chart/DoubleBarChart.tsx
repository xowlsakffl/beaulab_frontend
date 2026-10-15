"use client";

import type { ApexOptions } from "apexcharts";
import { ApexChart as ReactApexChart } from "./ApexChart";

import { buildChartTooltip, CHART_TOOLTIP_STYLES } from "./chartTooltip";

export type BarChartSeries = {
  name: string;
  data: Array<number | null>;
};

type DoubleBarChartProps = {
  categories: string[];
  series: BarChartSeries[];
  colors?: string[];
  height?: number | string;
  minWidth?: number;
  yAxisStepSize?: number;
  yAxisMax?: number;
  valueFormatter?: (value: number) => string;
  axisValueFormatter?: (value: number) => string;
  /** 시리즈를 나란히 두지 않고 한 막대에 쌓는다. */
  stacked?: boolean;
  tooltipLabels?: string[];
  xAxisTickAmount?: number;
  columnWidth?: string;
  borderRadius?: number;
  hideZeroBarsWhenGrouped?: boolean;
  sharedTooltip?: boolean;
  showLegend?: boolean;
  tooltipTotalLabel?: string;
};

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function installGroupedBarHitAreas(chartElement: HTMLElement) {
  chartElement.querySelectorAll(".beaulab-bar-hit-area").forEach((element) => element.remove());

  const grid = chartElement.querySelector<SVGGraphicsElement>(".apexcharts-grid");
  const gridHeight = grid?.getBBox().height ?? 0;

  if (gridHeight <= 0) return;

  chartElement
    .querySelectorAll<SVGGraphicsElement>(".apexcharts-bar-area:not(.beaulab-bar-hit-area)")
    .forEach((bar) => {
      const value = Number(bar.getAttribute("val") ?? 0);

      if (!Number.isFinite(value) || !(bar.parentNode instanceof SVGElement)) return;

      const bounds = bar.getBBox();
      const hitArea = document.createElementNS(SVG_NAMESPACE, "rect");

      hitArea.setAttribute("class", "apexcharts-bar-area beaulab-bar-hit-area");
      hitArea.setAttribute("x", String(bounds.x));
      hitArea.setAttribute("y", "0");
      hitArea.setAttribute("width", String(bounds.width));
      hitArea.setAttribute("height", String(gridHeight));

      ["barWidth", "cx", "cy", "j", "val"].forEach((attribute) => {
        const attributeValue = bar.getAttribute(attribute);
        if (attributeValue !== null) hitArea.setAttribute(attribute, attributeValue);
      });

      ["mousemove", "mouseup", "mouseout"].forEach((eventName) => {
        hitArea.addEventListener(eventName, (event) => {
          if (!(event instanceof MouseEvent)) return;

          bar.dispatchEvent(
            new MouseEvent(eventName, {
              bubbles: false,
              cancelable: true,
              view: window,
              detail: event.detail,
              screenX: event.screenX,
              screenY: event.screenY,
              clientX: event.clientX,
              clientY: event.clientY,
              ctrlKey: event.ctrlKey,
              altKey: event.altKey,
              shiftKey: event.shiftKey,
              metaKey: event.metaKey,
              button: event.button,
              buttons: event.buttons,
              relatedTarget: event.relatedTarget,
            }),
          );
        });
      });

      bar.parentNode.insertBefore(hitArea, bar.parentNode.firstChild);
    });
}

export default function DoubleBarChart({
  categories,
  series,
  colors = ["#C2D6FF", "#465FFF"],
  height = 300,
  minWidth = 760,
  yAxisStepSize,
  yAxisMax,
  valueFormatter = (value) => `${value}`,
  axisValueFormatter = (value) => `${value}`,
  stacked = false,
  tooltipLabels,
  xAxisTickAmount,
  columnWidth,
  borderRadius = 4,
  hideZeroBarsWhenGrouped = false,
  sharedTooltip = stacked,
  showLegend = false,
  tooltipTotalLabel,
}: DoubleBarChartProps) {
  const labelCount = Math.min(categories.length, Math.max(2, xAxisTickAmount ?? categories.length));
  const visibleLabels = new Set(
    Array.from(
      { length: labelCount },
      (_, index) => categories[Math.round((index * (categories.length - 1)) / Math.max(1, labelCount - 1))],
    ),
  );
  const options: ApexOptions = {
    colors,
    chart: {
      type: "bar",
      stacked,
      height,
      parentHeightOffset: 0,
      toolbar: {
        show: false,
      },
      animations: {
        enabled: false,
      },
      fontFamily: "inherit",
      // 누적 막대와 공통 툴팁에는 개별 막대의 전체 높이 hit 영역을 만들지 않는다.
      events: {
        mounted: (chartContext) => {
          if (!stacked && !sharedTooltip) requestAnimationFrame(() => installGroupedBarHitAreas(chartContext.el));
        },
        updated: (chartContext) => {
          if (!stacked && !sharedTooltip) requestAnimationFrame(() => installGroupedBarHitAreas(chartContext.el));
        },
      },
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: columnWidth ?? (stacked ? "60%" : "32%"),
        borderRadius,
        borderRadiusApplication: "end",
        borderRadiusWhenStacked: "last",
        hideZeroBarsWhenGrouped,
      },
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      show: false,
      width: 0,
    },
    xaxis: {
      categories,
      tickAmount: xAxisTickAmount !== undefined ? categories.length : undefined,
      crosshairs: {
        show: false,
      },
      tooltip: {
        enabled: false,
      },
      axisTicks: {
        show: false,
      },
      axisBorder: {
        show: false,
      },
      labels: {
        ...(xAxisTickAmount !== undefined
          ? {
              rotate: 0,
              hideOverlappingLabels: false,
              formatter: (value: string) => (visibleLabels.has(value) ? value : ""),
            }
          : {}),
        style: {
          fontSize: "12px",
          colors: "#373D3F",
        },
      },
    },
    yaxis: {
      min: 0,
      max: yAxisMax,
      stepSize: yAxisStepSize,
      forceNiceScale: yAxisStepSize === undefined,
      labels: {
        formatter: axisValueFormatter,
        style: {
          fontSize: "12px",
          colors: "#344054",
        },
      },
    },
    fill: {
      opacity: 1,
    },
    tooltip: {
      shared: sharedTooltip,
      intersect: !sharedTooltip,
      followCursor: true,
      onDatasetHover: {
        highlightDataSeries: false,
      },
      custom: ({ series: chartSeries, seriesIndex, dataPointIndex, w }) => {
        if (sharedTooltip) {
          const visibleSeries = series
            .map((item, index) => ({ ...item, index }))
            .filter(({ index }) => !w.globals.collapsedSeriesIndices.includes(index));
          const dateLabel = tooltipLabels?.[dataPointIndex] ?? categories[dataPointIndex];
          const total = visibleSeries.reduce(
            (sum, { index }) => sum + Number(chartSeries[index]?.[dataPointIndex] ?? 0),
            0,
          );
          const totalContent = tooltipTotalLabel
            ? buildChartTooltip({
                color: "#344054",
                label: `${dateLabel ? `${dateLabel} · ` : ""}${visibleSeries.length < series.length ? "표시 합계" : tooltipTotalLabel}`,
                value: valueFormatter(total),
              })
            : "";
          return (
            totalContent +
            visibleSeries
              .map((item) =>
                buildChartTooltip({
                  color: String(w.globals.colors[item.index] ?? colors[item.index] ?? "#F580AB"),
                  label: `${!tooltipTotalLabel && dateLabel ? `${dateLabel} · ` : ""}${item.name}`,
                  value: valueFormatter(Number(chartSeries[item.index]?.[dataPointIndex] ?? 0)),
                }),
              )
              .join("")
          );
        }
        const value = Number(chartSeries[seriesIndex]?.[dataPointIndex] ?? 0);

        return buildChartTooltip({
          color: String(w.globals.colors[seriesIndex] ?? colors[seriesIndex] ?? "#F580AB"),
          label: `${tooltipLabels?.[dataPointIndex] ? `${tooltipLabels[dataPointIndex]} · ` : ""}${String(w.globals.seriesNames[seriesIndex] ?? "")}`,
          value: valueFormatter(value),
        });
      },
    },
    states: {
      hover: {
        filter: {
          type: "none",
        },
      },
      active: {
        filter: {
          type: "none",
        },
      },
    },
    legend: {
      show: showLegend,
      showForSingleSeries: true,
      position: "top",
      horizontalAlign: "left",
      fontSize: "12px",
      fontWeight: 500,
      labels: { colors: "#667085" },
      markers: { size: 5, shape: "square", strokeWidth: 0 },
      itemMargin: { horizontal: 8, vertical: 4 },
      onItemClick: { toggleDataSeries: true },
      onItemHover: { highlightDataSeries: false },
    },
    grid: {
      borderColor: "#F2F4F7",
      strokeDashArray: 0,
    },
  };

  return (
    <div
      className={`tailadmin-chart-with-static-tooltip ${stacked || sharedTooltip ? "" : "tailadmin-chart-with-vertical-bar-hit-areas"} tailadmin-chart-with-hidden-zero-bars max-w-full min-w-0 ${minWidth > 0 ? "custom-scrollbar overflow-x-auto" : "overflow-visible"}`}
      style={{ height: typeof height === "string" ? height : undefined }}
    >
      <style>{`
        ${CHART_TOOLTIP_STYLES}
        .tailadmin-chart-with-vertical-bar-hit-areas .apexcharts-bar-area:not(.beaulab-bar-hit-area) {
          pointer-events: none;
        }
        .tailadmin-chart-with-vertical-bar-hit-areas .beaulab-bar-hit-area {
          fill: transparent;
          fill-opacity: 0;
        }
        .tailadmin-chart-with-vertical-bar-hit-areas .beaulab-bar-hit-area:hover {
          fill: #f2f4f7;
          fill-opacity: 0.8;
        }
        .tailadmin-chart-with-hidden-zero-bars .apexcharts-bar-area:not(.beaulab-bar-hit-area)[val="0"] {
          opacity: 0 !important;
        }
      `}</style>
      <div
        className={minWidth > 0 ? "-ml-1" : "w-full min-w-0"}
        style={{ minWidth, height: typeof height === "string" ? height : undefined }}
      >
        <ReactApexChart options={options} series={series} type="bar" height={height} width="100%" />
      </div>
    </div>
  );
}
