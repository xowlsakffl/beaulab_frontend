import type { HospitalChatbot } from "./chatbot";
import { CLOSE_ICON } from "./icons";

const DAYS = ["", "월", "화", "수", "목", "금", "토", "일"];

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function openOperatingHours(chatbot: HospitalChatbot, trigger: HTMLButtonElement): void {
  const panel = chatbot.panel;
  if (!panel || chatbot.closeOperatingHours) return;
  const controller = new AbortController();
  const overlay = element("div", "hours-overlay");
  const sheet = element("section", "hours-sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "운영시간");
  const header = element("div", "hours-header");
  const close = element("button", "hours-close");
  close.type = "button";
  close.setAttribute("aria-label", "운영시간 닫기");
  close.innerHTML = CLOSE_ICON;
  header.append(element("h3", "hours-title", "운영시간"), close);
  const content = element("div", "hours-content");
  sheet.append(header, content);
  overlay.append(sheet);
  const background = [...panel.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
  const previousInert = background.map((node) => node.inert);
  background.forEach((node) => { node.inert = true; });
  panel.append(overlay);
  trigger.setAttribute("aria-expanded", "true");
  chatbot.closeOperatingHours = () => {
    controller.abort();
    overlay.remove();
    background.forEach((node, index) => { node.inert = previousInert[index] ?? false; });
    trigger.setAttribute("aria-expanded", "false");
    chatbot.closeOperatingHours = null;
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
  };
  close.addEventListener("click", () => chatbot.closeOperatingHours?.());
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) chatbot.closeOperatingHours?.();
  });
  sheet.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = [...sheet.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && chatbot.shadow?.activeElement === first) {
      event.preventDefault();
      last?.focus({ preventScroll: true });
    } else if (!event.shiftKey && chatbot.shadow?.activeElement === last) {
      event.preventDefault();
      first?.focus({ preventScroll: true });
    }
  });
  close.focus({ preventScroll: true });

  async function load(): Promise<void> {
    if (chatbot.availability?.operating_schedule) paint();
    else {
      const loading = element("div", "hours-loading");
      loading.setAttribute("role", "status");
      loading.setAttribute("aria-label", "운영시간 불러오는 중");
      loading.append(element("div", "spinner"));
      content.replaceChildren(loading);
    }
    await chatbot.loadAvailability(controller.signal);
    if (controller.signal.aborted) return;
    paint();
  }

  function paint(): void {
    const availability = chatbot.availability;
    const schedule = availability?.operating_schedule;
    content.replaceChildren();
    if (!schedule) {
      const retry = element("button", "back", "다시 시도");
      retry.type = "button";
      retry.addEventListener("click", () => void load());
      const error = element("p", "hours-note", "운영시간을 확인하지 못했습니다.");
      error.setAttribute("role", "alert");
      content.append(error, retry);
      return;
    }
    if (availability.reason === "FORCE_CLOSED") {
      content.append(element("p", "hours-note", "현재 상담원 연결이 일시 중단되었습니다."));
    }
    const periods = element("ul", "hours-periods");
    // API의 점심 전후 구간을 요일별 운영시간으로 합치고 점심시간은 아래에서 한 번 안내한다.
    const daily = new Map<number, { start: string; end: string }>();
    for (const period of schedule.periods) {
      for (const day of period.days) {
        const existing = daily.get(day);
        daily.set(day, {
          start: existing && existing.start < period.opens_at ? existing.start : period.opens_at,
          end: existing && existing.end > period.closes_at ? existing.end : period.closes_at,
        });
      }
    }
    const groups = new Map<string, number[]>();
    for (const [day, time] of [...daily.entries()].sort(([left], [right]) => left - right)) {
      const label = `${time.start} ~ ${time.end}`;
      groups.set(label, [...(groups.get(label) ?? []), day]);
    }
    for (const [time, days] of groups) {
      const row = element("li", "hours-period");
      row.append(
        element("span", "hours-days", days.map((day) => DAYS[day]).join(", ")),
        element("span", "hours-time", time),
      );
      periods.append(row);
    }
    content.append(periods);
    if (!schedule.periods.length) content.append(element("p", "hours-note", "운영하는 요일이 없습니다."));
    if (schedule.break_starts_at && schedule.break_ends_at) {
      content.append(element("p", "hours-note", `점심시간 ${schedule.break_starts_at} ~ ${schedule.break_ends_at}`));
    }
    content.append(element("h4", "hours-subtitle", "14일 이내에 예정된 휴일"));
    const holidays = element("ul", "hours-holidays");
    for (const date of schedule.holidays) holidays.append(element("li", "hours-holiday", date));
    content.append(holidays);
    if (!schedule.holidays.length) content.append(element("p", "hours-note", "예정된 휴일이 없습니다."));
  }
  void load();
}
