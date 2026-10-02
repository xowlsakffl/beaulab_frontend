import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  HospitalChatbotWeeklyScheduleCard,
  HospitalChatbotLunchTime,
} from "@/components/hospital-chatbot/operating-hours/HospitalChatbotWeeklyScheduleCard";
import { HospitalChatbotForceCloseCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotForceCloseCard";
import { HospitalChatbotClosureDatesCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotClosureDatesCard";
import { HospitalChatbotPublicHolidays } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotPublicHolidays";

afterEach(cleanup);
it("연속 휴무 기간은 한 행으로 표시하고 한 번에 삭제한다", () => {
  const onChange = vi.fn();
  render(
    <HospitalChatbotClosureDatesCard
      disabled={false}
      onChange={onChange}
      closureDates={[{ date: "2026-10-15", endDate: "2026-10-16", reason: "휴무" }]}
    />,
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("2026.10.15 ~ 2026.10.16")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "2026-10-15 휴무일 삭제" }));
  expect(onChange).toHaveBeenCalledWith([]);
});
it("공휴일은 개별 선택만 제공하고 해제가 저장 값에 반영된다", () => {
  const onChange = vi.fn();
  render(<HospitalChatbotPublicHolidays value={["LUNAR_NEW_YEAR", "CHUSEOK"]} disabled={false} onChange={onChange} />);
  expect(screen.queryByRole("checkbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "추석" }));
  expect(onChange).toHaveBeenLastCalledWith(["LUNAR_NEW_YEAR"]);
});

it("점심시간은 공통 시간 하나로 켜고 끈다", () => {
  const onChange = vi.fn();
  const props = {
    disabled: false,
    onChange,
    startsAt: "",
    endsAt: "",
  };
  const view = render(<HospitalChatbotLunchTime {...props} />);
  fireEvent.click(screen.getByRole("switch", { name: "점심시간 사용" }));
  expect(onChange).toHaveBeenCalledWith("12:00", "13:00");
  view.rerender(<HospitalChatbotLunchTime {...props} startsAt="12:00" endsAt="13:00" />);
  fireEvent.change(screen.getByLabelText("점심 종료 시간"), { target: { value: "13:30" } });
  expect(onChange).toHaveBeenLastCalledWith("12:00", "13:30");
  fireEvent.click(screen.getByRole("switch", { name: "점심시간 사용" }));
  expect(onChange).toHaveBeenLastCalledWith("", "");
});
it("요일별 시간 변경과 운영 스위치가 기존 콜백을 유지한다", () => {
  const onChange = vi.fn();
  render(
    <HospitalChatbotWeeklyScheduleCard
      disabled={false}
      onChange={onChange}
      weeklySchedule={[
        { dayOfWeek: 1, isOpen: true, opensAt: "09:00", closesAt: "18:00" },
        { dayOfWeek: 7, isOpen: false, opensAt: "09:00", closesAt: "18:00" },
      ]}
    />,
  );
  fireEvent.change(screen.getByLabelText("월요일 시작 시간"), { target: { value: "10:00" } });
  expect(onChange).toHaveBeenCalledWith(1, { opensAt: "10:00" });
  fireEvent.click(screen.getByRole("switch", { name: "일요일 상담 운영" }));
  expect(onChange).toHaveBeenCalledWith(7, { isOpen: true });
  expect(screen.queryByLabelText("일요일 시작 시간")).toBeNull();
});
it("상담 중단 사유를 입력할 수 있고 저장 중 스위치가 잠긴다", () => {
  const onToggle = vi.fn();
  render(
    <HospitalChatbotForceCloseCard
      isForceClosed
      forceClosedReason="점검"
      disabled
      onToggle={onToggle}
      onReasonChange={vi.fn()}
    />,
  );
  expect((screen.getByLabelText("중단 사유 (선택)") as HTMLInputElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("switch", { name: "상담 연결 중단" }));
  expect(onToggle).not.toHaveBeenCalled();
});
it("휴무일 필수 검증과 쓰레기통 삭제를 유지한다", () => {
  const onChange = vi.fn();
  render(
    <HospitalChatbotClosureDatesCard
      disabled={false}
      onChange={onChange}
      closureDates={[{ date: "2026-10-09", reason: "한글날" }]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "휴무일 추가" }));
  expect(screen.getByRole("alert").textContent).toBe("휴무 시작일과 종료일을 선택해 주세요.");
  fireEvent.click(screen.getByRole("button", { name: "2026-10-09 휴무일 삭제" }));
  expect(onChange).toHaveBeenCalledWith([]);
});
