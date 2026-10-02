import { afterEach, describe, expect, it, vi } from "vitest";
import { HospitalChatbot } from "../src/chatbot";
import type { HospitalChatbotAvailability } from "../src/types";

const availability: HospitalChatbotAvailability = {
  timezone: "Asia/Seoul", checked_at: "2026-10-02T10:00:00+09:00", is_available: true,
  reason: "OPEN", message: null, next_open_at: null,
  operating_schedule: {
    periods: [{ days: [1, 2, 3, 4, 5], opens_at: "09:00", closes_at: "12:00" }],
    break_starts_at: "12:00", break_ends_at: "13:00",
    holidays: ["2026-10-03", "2026-10-09"], from: "2026-10-02", to: "2026-10-15",
  },
};
let chatbot: HospitalChatbot;
async function flush() { for (let i = 0; i < 12; i++) await Promise.resolve(); }
async function mount(load = async () => availability) {
  chatbot = new HospitalChatbot({ initiallyOpen: true, loadQnas: async () => [], loadAvailability: load });
  chatbot.mount();
  await flush();
}
function click(selector: string) { chatbot.shadow!.querySelector<HTMLButtonElement>(selector)!.click(); }
afterEach(() => chatbot?.destroy());

describe("운영시간 보기", () => {
  it("점심 전후는 요일별 한 줄로 합치고 포커스가 채팅을 스크롤하지 않는다", async () => {
    await mount(async () => ({ ...availability, operating_schedule: {
      ...availability.operating_schedule!,
      periods: [
        { days: [1, 2, 3], opens_at: "10:00", closes_at: "13:00" },
        { days: [1, 2, 3], opens_at: "16:00", closes_at: "19:00" },
        { days: [4, 5], opens_at: "09:00", closes_at: "13:00" },
        { days: [4], opens_at: "16:00", closes_at: "23:00" },
        { days: [5], opens_at: "16:00", closes_at: "18:00" },
      ], break_starts_at: "13:00", break_ends_at: "16:00",
    } }));
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    click(".hours-trigger");
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    const rows = [...chatbot.shadow!.querySelectorAll(".hours-period")];
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ["월, 화, 수", "10:00 ~ 19:00"], ["목", "09:00 ~ 23:00"], ["금", "09:00 ~ 18:00"],
    ]);
    expect(chatbot.shadow!.querySelector(".hours-content")!.textContent).not.toContain("Timezone");
    click(".hours-close");
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    focus.mockRestore();
  });
  it("운영시간과 점심시간, 예정된 휴일을 보여주고 닫으면 포커스를 돌려준다", async () => {
    await mount();
    click(".hours-trigger");
    await flush();
    const sheet = chatbot.shadow!.querySelector(".hours-sheet")!;
    expect(sheet.textContent).toContain("월, 화, 수, 목, 금");
    expect(sheet.textContent).toContain("점심시간 12:00 ~ 13:00");
    expect(sheet.textContent).toContain("14일 이내에 예정된 휴일");
    expect(sheet.textContent).toContain("2026-10-09");
    expect(chatbot.body!.inert).toBe(true);
    click(".hours-close");
    expect(chatbot.body!.inert).toBeFalsy();
    expect(chatbot.shadow!.activeElement?.className).toBe("hours-trigger");
  });

  it("Escape는 챗봇 대신 시트만 닫으며 배경 클릭과 위젯 닫기도 정리한다", async () => {
    await mount();
    click(".hours-trigger");
    chatbot.shadow!.querySelector(".hours-close")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    expect(chatbot.isOpen).toBe(true);
    expect(chatbot.closeOperatingHours).toBeNull();
    click(".hours-trigger");
    click(".hours-overlay");
    expect(chatbot.closeOperatingHours).toBeNull();
    await flush();
    click(".hours-trigger");
    chatbot.close();
    expect(chatbot.shadow!.querySelector(".hours-overlay")).toBeNull();
  });

  it("실패한 조회는 휴일 없음으로 표시하지 않고 다시 시도한다", async () => {
    let fails = false;
    await mount(async () => { if (fails) throw new Error("실패"); return availability; });
    fails = true;
    click(".hours-trigger");
    await flush();
    expect(chatbot.shadow!.querySelector(".hours-content")!.textContent).toContain("확인하지 못했습니다");
    fails = false;
    click(".hours-content .back");
    await flush();
    expect(chatbot.shadow!.querySelectorAll(".hours-holiday")).toHaveLength(2);
  });

  it("예정 휴일 없음과 강제 중단을 구분하고 다시 열 때 최신 설정을 조회한다", async () => {
    let calls = 0;
    await mount(async () => { calls++; return { ...availability, reason: "FORCE_CLOSED", is_available: false,
      operating_schedule: { ...availability.operating_schedule!, holidays: [] } }; });
    click(".hours-trigger");
    await flush();
    expect(chatbot.shadow!.querySelector(".hours-content")!.textContent).toContain("일시 중단");
    expect(chatbot.shadow!.querySelector(".hours-content")!.textContent).toContain("예정된 휴일이 없습니다");
    click(".hours-close");
    click(".hours-trigger");
    await flush();
    expect(calls).toBe(3);
  });

  it("닫아 취소된 요청을 다시 사용하지 않고 늦은 응답도 무시한다", async () => {
    let resolveOld: (value: HospitalChatbotAvailability) => void = () => {};
    let calls = 0;
    await mount(async () => {
      calls++;
      if (calls === 2) return new Promise((resolve) => { resolveOld = resolve; });
      return availability;
    });
    click(".hours-trigger");
    expect(chatbot.shadow!.querySelector(".hours-loading")).toBeNull();
    expect(chatbot.shadow!.querySelectorAll(".hours-holiday")).toHaveLength(2);
    click(".hours-close");
    click(".hours-trigger");
    await flush();
    expect(calls).toBe(3);
    resolveOld({ ...availability, operating_schedule: null });
    await flush();
    expect(chatbot.shadow!.querySelectorAll(".hours-holiday")).toHaveLength(2);
    expect(chatbot.availability?.operating_schedule).not.toBeNull();
  });
});
