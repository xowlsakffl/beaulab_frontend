export const HOSPITAL_CHATBOT_TIMEZONE = "Asia/Seoul";

/** 백엔드가 366개까지 저장한다. */
export const MAX_HOSPITAL_CHATBOT_CLOSURE_DATES = 366;

export const HOSPITAL_CHATBOT_WEEKDAYS = [
  { day: 1, label: "월요일", short: "월" },
  { day: 2, label: "화요일", short: "화" },
  { day: 3, label: "수요일", short: "수" },
  { day: 4, label: "목요일", short: "목" },
  { day: 5, label: "금요일", short: "금" },
  { day: 6, label: "토요일", short: "토" },
  { day: 7, label: "일요일", short: "일" },
] as const;

export type HospitalChatbotOperatingHoursApi = {
  timezone: string;
  configured: boolean;
  is_force_closed: boolean;
  force_closed_reason: string | null;
  public_holiday_codes?: string[];
  break_starts_at?: string | null;
  break_ends_at?: string | null;
  weekly_schedule: {
    day_of_week: number;
    is_open: boolean;
    opens_at: string | null;
    closes_at: string | null;
  }[];
  closure_dates: { date: string; end_date?: string; reason: string | null }[];
};

export type HospitalChatbotDaySchedule = {
  dayOfWeek: number;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
};

export type HospitalChatbotClosureDate = {
  date: string;
  endDate?: string;
  reason: string;
};

export type HospitalChatbotOperatingHoursForm = {
  isForceClosed: boolean;
  forceClosedReason: string;
  publicHolidayCodes?: string[];
  breakStartsAt?: string;
  breakEndsAt?: string;
  weeklySchedule: HospitalChatbotDaySchedule[];
  closureDates: HospitalChatbotClosureDate[];
};

const DEFAULT_OPENS_AT = "09:00";
const DEFAULT_CLOSES_AT = "18:00";

function timeValue(value: string | null): string {
  return typeof value === "string" ? value.slice(0, 5) : "";
}

export function emptyHospitalChatbotOperatingHoursForm(): HospitalChatbotOperatingHoursForm {
  return {
    isForceClosed: false,
    forceClosedReason: "",
    publicHolidayCodes: [],
    breakStartsAt: "",
    breakEndsAt: "",
    weeklySchedule: HOSPITAL_CHATBOT_WEEKDAYS.map(({ day }) => ({
      dayOfWeek: day,
      isOpen: day <= 5,
      opensAt: DEFAULT_OPENS_AT,
      closesAt: DEFAULT_CLOSES_AT,
    })),
    closureDates: [],
  };
}

export function normalizeHospitalChatbotOperatingHours(
  api: HospitalChatbotOperatingHoursApi,
): HospitalChatbotOperatingHoursForm {
  const byDay = new Map(api.weekly_schedule.map((item) => [item.day_of_week, item]));

  return {
    isForceClosed: Boolean(api.is_force_closed),
    forceClosedReason: api.force_closed_reason ?? "",
    publicHolidayCodes: api.public_holiday_codes ?? [],
    breakStartsAt: timeValue(api.break_starts_at ?? null),
    breakEndsAt: timeValue(api.break_ends_at ?? null),
    weeklySchedule: HOSPITAL_CHATBOT_WEEKDAYS.map(({ day }) => {
      const item = byDay.get(day);
      return {
        dayOfWeek: day,
        isOpen: Boolean(item?.is_open),
        opensAt: timeValue(item?.opens_at ?? null) || DEFAULT_OPENS_AT,
        closesAt: timeValue(item?.closes_at ?? null) || DEFAULT_CLOSES_AT,
      };
    }),
    closureDates: [...api.closure_dates]
      .sort((left, right) => left.date.localeCompare(right.date))
      .map((item) => ({ date: item.date, endDate: item.end_date ?? item.date, reason: item.reason ?? "" })),
  };
}

export function buildHospitalChatbotOperatingHoursPayload(form: HospitalChatbotOperatingHoursForm) {
  return {
    is_force_closed: form.isForceClosed,
    public_holiday_codes: form.publicHolidayCodes ?? [],
    break_starts_at: form.breakStartsAt || null,
    break_ends_at: form.breakEndsAt || null,
    force_closed_reason:
      form.isForceClosed && form.forceClosedReason.trim() !== "" ? form.forceClosedReason.trim() : null,
    weekly_schedule: form.weeklySchedule.map((day) => ({
      day_of_week: day.dayOfWeek,
      is_open: day.isOpen,
      opens_at: day.isOpen ? day.opensAt : null,
      closes_at: day.isOpen ? day.closesAt : null,
    })),
    closure_dates: [...form.closureDates]
      .sort((left, right) => left.date.localeCompare(right.date))
      .map((item) => ({
        date: item.date,
        end_date: item.endDate ?? item.date,
        reason: item.reason.trim() === "" ? null : item.reason.trim(),
      })),
  };
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 백엔드 HospitalChatBotOperatingHoursUpdateForStaffRequest와 같은 규칙을 먼저 확인한다. */
export function validateHospitalChatbotOperatingHoursForm(form: HospitalChatbotOperatingHoursForm): string | null {
  if (form.forceClosedReason.trim().length > 255) return "중단 사유는 255자 이하로 입력해 주세요.";
  if (form.breakStartsAt || form.breakEndsAt) {
    if (!TIME_PATTERN.test(form.breakStartsAt ?? "") || !TIME_PATTERN.test(form.breakEndsAt ?? ""))
      return "점심시간의 시작과 종료를 입력해 주세요.";
    if (form.breakStartsAt! >= form.breakEndsAt!) return "점심 종료 시간은 시작 시간보다 늦어야 합니다.";
  }

  if (form.weeklySchedule.length !== HOSPITAL_CHATBOT_WEEKDAYS.length) {
    return "요일 설정 7개가 모두 필요합니다.";
  }

  for (const day of form.weeklySchedule) {
    if (!day.isOpen) continue;

    const label = HOSPITAL_CHATBOT_WEEKDAYS.find((item) => item.day === day.dayOfWeek)?.label ?? "선택한 요일";
    if (!TIME_PATTERN.test(day.opensAt)) return `${label} 상담 시작 시간을 입력해 주세요.`;
    if (!TIME_PATTERN.test(day.closesAt)) return `${label} 상담 종료 시간을 입력해 주세요.`;
    if (day.opensAt >= day.closesAt) return `${label} 상담 종료 시간은 시작 시간보다 늦어야 합니다.`;
  }

  if (form.closureDates.length > MAX_HOSPITAL_CHATBOT_CLOSURE_DATES) {
    return `휴무일은 ${MAX_HOSPITAL_CHATBOT_CLOSURE_DATES}개까지 등록할 수 있습니다.`;
  }

  const seen = new Set<string>();
  let previousEnd = "";
  for (const closure of [...form.closureDates].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!DATE_PATTERN.test(closure.date)) return "휴무일 날짜를 선택해 주세요.";
    if (seen.has(closure.date)) return `휴무일 ${closure.date}이 중복되었습니다.`;
    seen.add(closure.date);
    const end = closure.endDate ?? closure.date;
    if (!DATE_PATTERN.test(end) || end < closure.date) return "휴무 종료일을 확인해 주세요.";
    if (closure.date <= previousEnd) return "지정 휴무 기간이 겹칩니다.";
    previousEnd = end;
    if (closure.reason.trim().length > 255) return "휴무 사유는 255자 이하로 입력해 주세요.";
  }

  return null;
}

export function hasOpenDay(form: HospitalChatbotOperatingHoursForm): boolean {
  return form.weeklySchedule.some((day) => day.isOpen);
}

export function addHospitalChatbotClosureRange(
  existing: HospitalChatbotClosureDate[],
  start: string,
  end: string,
  reason: string,
): { dates: HospitalChatbotClosureDate[]; error?: never } | { error: string; dates?: never } {
  if (!start || !end) return { error: "휴무 시작일과 종료일을 선택해 주세요." };
  const from = new Date(`${start}T00:00:00Z`);
  const to = new Date(`${end}T00:00:00Z`);
  if (
    ![from, to].every((date) => Number.isFinite(date.getTime())) ||
    from.toISOString().slice(0, 10) !== start ||
    to.toISOString().slice(0, 10) !== end
  )
    return { error: "올바른 휴무일 날짜를 선택해 주세요." };
  if (start > end) return { error: "종료일은 시작일보다 빠를 수 없습니다." };
  if (existing.length >= MAX_HOSPITAL_CHATBOT_CLOSURE_DATES)
    return { error: `휴무일은 ${MAX_HOSPITAL_CHATBOT_CLOSURE_DATES}개까지 등록할 수 있습니다.` };
  const overlap = existing.find((item) => start <= (item.endDate ?? item.date) && end >= item.date);
  if (overlap)
    return { error: `이미 등록한 휴무 기간과 겹칩니다. (${overlap.date} ~ ${overlap.endDate ?? overlap.date})` };
  return {
    dates: [...existing, { date: start, endDate: end, reason: reason.trim() }].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
  };
}
