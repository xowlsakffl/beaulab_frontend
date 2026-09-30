export type StatisticsSummary = {
  as_of: string;
  has_members: boolean;
  has_visits: boolean;
  today_visits: { value: number | null; change_percent: number | null };
  month_visits: { value: number | null; change_percent: number | null };
  total_members: { value: number; increase: number };
  today_signups: { value: number; change_percent: number | null };
};
export type StatisticsChannels = { total: number; items: { channel: string; label: string; count: number; percentage: number }[] };

const SIGNUP_CHANNEL_DISPLAY_ORDER = [
  { channel: "KAKAO", label: "카카오" },
  { channel: "NAVER", label: "네이버" },
  { channel: "GOOGLE", label: "구글" },
  { channel: "INSTAGRAM", label: "인스타" },
  { channel: "EMAIL", label: "이메일" },
  { channel: "EMAIL_NO_CONTACT", label: "이메일" },
];

export function orderStatisticsChannels(items: StatisticsChannels["items"]): StatisticsChannels["items"] {
  const order = new Set(SIGNUP_CHANNEL_DISPLAY_ORDER.map(({ channel }) => channel));
  return [
    ...SIGNUP_CHANNEL_DISPLAY_ORDER.map(({ channel, label }) => ({
      channel,
      count: 0,
      percentage: 0,
      ...items.find((item) => item.channel === channel),
      label,
    })),
    ...items.filter((item) => !order.has(item.channel)).sort((a, b) => a.channel.localeCompare(b.channel)),
  ];
}
export type StatisticsVisits = { period: "daily" | "monthly"; has_data: boolean; points: { date: string; label: string; count: number }[] };

export function formatChange(value: number | null): string {
  if (value === null) return "비교 기준 없음";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}
