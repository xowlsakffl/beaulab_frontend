import { describe, expect, it } from "vitest";

import {
  buildHospitalChatbotOperatingHoursPayload,
  emptyHospitalChatbotOperatingHoursForm,
  hasOpenDay,
  normalizeHospitalChatbotOperatingHours,
  validateHospitalChatbotOperatingHoursForm,
} from "@/lib/hospital-chatbot/operating-hours";
import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";

describe("hospital chatbot operating hours", () => {
  it("keeps the staff route reachable with the existing common permission", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/operating-hours")).toEqual(["common.access"]);
  });

  it("normalizes the API payload into seven ordered days", () => {
    const form = normalizeHospitalChatbotOperatingHours({
      timezone: "Asia/Seoul",
      configured: true,
      is_force_closed: true,
      force_closed_reason: "시스템 점검",
      weekly_schedule: [
        { day_of_week: 3, is_open: true, opens_at: "10:00:00", closes_at: "19:00:00" },
        { day_of_week: 1, is_open: false, opens_at: null, closes_at: null },
      ],
      closure_dates: [
        { date: "2026-10-03", reason: "개천절" },
        { date: "2026-01-01", reason: null },
      ],
    });

    expect(form.isForceClosed).toBe(true);
    expect(form.forceClosedReason).toBe("시스템 점검");
    expect(form.weeklySchedule.map((day) => day.dayOfWeek)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(form.weeklySchedule[2]).toEqual({ dayOfWeek: 3, isOpen: true, opensAt: "10:00", closesAt: "19:00" });
    expect(form.weeklySchedule[0].isOpen).toBe(false);
    expect(form.closureDates).toEqual([
      { date: "2026-01-01", reason: "" },
      { date: "2026-10-03", reason: "개천절" },
    ]);
  });

  it("rejects an open day without a valid time range", () => {
    const form = emptyHospitalChatbotOperatingHoursForm();
    form.weeklySchedule[0] = { dayOfWeek: 1, isOpen: true, opensAt: "18:00", closesAt: "09:00" };

    expect(validateHospitalChatbotOperatingHoursForm(form)).toBe("월요일 상담 종료 시간은 시작 시간보다 늦어야 합니다.");

    form.weeklySchedule[0] = { dayOfWeek: 1, isOpen: true, opensAt: "", closesAt: "18:00" };
    expect(validateHospitalChatbotOperatingHoursForm(form)).toBe("월요일 상담 시작 시간을 입력해 주세요.");
  });

  it("rejects duplicated closure dates", () => {
    const form = emptyHospitalChatbotOperatingHoursForm();
    form.closureDates = [
      { date: "2026-01-01", reason: "신정" },
      { date: "2026-01-01", reason: "" },
    ];

    expect(validateHospitalChatbotOperatingHoursForm(form)).toBe("휴무일 2026-01-01이 중복되었습니다.");
  });

  it("sends null times for closed days and trims closure reasons", () => {
    const form = emptyHospitalChatbotOperatingHoursForm();
    form.closureDates = [{ date: "2026-05-05", reason: "  어린이날  " }];

    const payload = buildHospitalChatbotOperatingHoursPayload(form);

    expect(payload.weekly_schedule).toHaveLength(7);
    expect(payload.weekly_schedule[5]).toEqual({ day_of_week: 6, is_open: false, opens_at: null, closes_at: null });
    expect(payload.weekly_schedule[0]).toEqual({
      day_of_week: 1,
      is_open: true,
      opens_at: "09:00",
      closes_at: "18:00",
    });
    expect(payload.closure_dates).toEqual([{ date: "2026-05-05", reason: "어린이날" }]);
  });

  it("sends the force close switch and drops the reason when it is off", () => {
    const form = emptyHospitalChatbotOperatingHoursForm();
    form.isForceClosed = true;
    form.forceClosedReason = "  시스템 점검  ";

    expect(buildHospitalChatbotOperatingHoursPayload(form)).toMatchObject({
      is_force_closed: true,
      force_closed_reason: "시스템 점검",
    });

    form.isForceClosed = false;

    expect(buildHospitalChatbotOperatingHoursPayload(form)).toMatchObject({
      is_force_closed: false,
      force_closed_reason: null,
    });
  });

  it("detects a schedule that never opens", () => {
    const form = emptyHospitalChatbotOperatingHoursForm();
    expect(hasOpenDay(form)).toBe(true);

    form.weeklySchedule = form.weeklySchedule.map((day) => ({ ...day, isOpen: false }));
    expect(hasOpenDay(form)).toBe(false);
  });
});
