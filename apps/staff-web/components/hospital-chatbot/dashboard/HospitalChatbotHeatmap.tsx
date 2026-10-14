import { DashboardCard } from "@/components/common/DashboardCard";
import {
  CHATBOT_DASHBOARD_HEAT_STEPS,
  CHATBOT_DASHBOARD_WEEKDAYS,
  heatStep,
  type ChatbotDashboardHeatCell,
} from "@/lib/hospital-chatbot/dashboard";

type HospitalChatbotHeatmapProps = {
  cells: ChatbotDashboardHeatCell[];
  loading?: boolean;
};

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/**
 * 요일×시 히트맵. 7×24 칸을 CSS grid로 그린다.
 *
 * 차트 라이브러리를 더 끌어오지 않는다. 칸 하나하나가 숫자 하나라 div로 충분하고,
 * 색만으로 읽지 않도록 칸마다 title과 aria-label에 건수를 적는다.
 */
export function HospitalChatbotHeatmap({ cells, loading = false }: HospitalChatbotHeatmapProps) {
  const counts = new Map<string, number>();
  let max = 0;
  for (const cell of cells) {
    counts.set(`${cell.dow}-${cell.hour}`, cell.count);
    if (cell.count > max) max = cell.count;
  }

  return (
    <DashboardCard
      title="요일 × 시간대"
      description="언제 몰리는지. 운영시간과 인력 배치의 근거입니다."
      loading={loading}
    >
      <div className="mt-4 overflow-x-auto">
        <div
          role="img"
          aria-label="요일과 시간대별 상담 요청 수"
          className="grid gap-0.5"
          style={{ gridTemplateColumns: `28px repeat(24, minmax(16px, 1fr))`, minWidth: 520 }}
        >
          <span />
          {HOURS.map((hour) => (
            <span key={hour} className="text-center text-[10px] leading-4 text-gray-400">
              {hour % 3 === 0 ? hour : ""}
            </span>
          ))}
          {CHATBOT_DASHBOARD_WEEKDAYS.map((label, index) => {
            const dow = index + 1;
            return <HeatRow key={dow} label={label} dow={dow} counts={counts} max={max} />;
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-gray-500">
          <span>적음</span>
          {CHATBOT_DASHBOARD_HEAT_STEPS.map((color) => (
            <span key={color} className="size-3 rounded-sm" style={{ backgroundColor: color }} />
          ))}
          <span>많음</span>
          {max > 0 ? (
            <span className="ml-2">최대 {max}건</span>
          ) : (
            <span className="ml-2">이 기간에 요청이 없습니다</span>
          )}
        </div>
      </div>
    </DashboardCard>
  );
}

function HeatRow({
  label,
  dow,
  counts,
  max,
}: {
  label: string;
  dow: number;
  counts: Map<string, number>;
  max: number;
}) {
  return (
    <>
      <span className="pr-1 text-right text-xs leading-5 text-gray-500">{label}</span>
      {HOURS.map((hour) => {
        const value = counts.get(`${dow}-${hour}`) ?? 0;
        const title = `${label}요일 ${hour}시 · ${value}건`;
        return (
          <span
            key={hour}
            title={title}
            aria-label={title}
            className="block h-5 rounded-sm"
            style={{ backgroundColor: heatStep(value, max) }}
          />
        );
      })}
    </>
  );
}
