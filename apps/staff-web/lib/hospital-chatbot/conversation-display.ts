export function messageDateLabel(value: string | null): string {
  if (!value || Number.isNaN(Date.parse(value))) return "";
  const date = new Date(value);
  const day = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
  const weekday = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", weekday: "short" }).format(date);
  return `${day} (${weekday})`;
}
