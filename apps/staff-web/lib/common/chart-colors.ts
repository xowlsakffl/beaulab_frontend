export const PASTEL_CHART_COLORS = {
  rose: "#F580AB",
  coral: "#FF8D97",
  peach: "#FFA282",
  apricot: "#FFBC70",
  butter: "#FFDA68",
  lemon: "#F9F871",
} as const;

export const PASTEL_CHART_PALETTE = [
  PASTEL_CHART_COLORS.rose,
  PASTEL_CHART_COLORS.coral,
  PASTEL_CHART_COLORS.peach,
  PASTEL_CHART_COLORS.apricot,
  PASTEL_CHART_COLORS.butter,
  PASTEL_CHART_COLORS.lemon,
];

// SVG 차트에서 사용하는 theme.css의 brand-500과 브랜드 농도 단계.
export const BRAND_CHART_COLOR = "#F580AB";
export const BRAND_CHART_HEAT_STEPS = ["#F2F4F7", "#FFEEF4", "#FFBCD3", BRAND_CHART_COLOR, "#E04A82"] as const;
