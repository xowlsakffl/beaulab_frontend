import { describe, expect, it } from "vitest";

import {
  closedNotice,
  elapsedSeconds,
  formatDuration,
  isActiveConsultation,
  type HospitalChatbotConsultation,
} from "../src/index";

function consultation(overrides: Partial<HospitalChatbotConsultation> = {}): HospitalChatbotConsultation {
  return {
    id: 1,
    status: "WAITING",
    requested_at: null,
    connected_at: null,
    ended_at: null,
    canceled_at: null,
    close_reason: null,
    assigned_staff_name: null,
    last_message_sequence: 0,
    ...overrides,
  };
}

describe("isActiveConsultation", () => {
  it("treats only waiting and connected as active", () => {
    expect(isActiveConsultation(consultation({ status: "WAITING" }))).toBe(true);
    expect(isActiveConsultation(consultation({ status: "CONNECTED" }))).toBe(true);
    expect(isActiveConsultation(consultation({ status: "ENDED" }))).toBe(false);
    expect(isActiveConsultation(consultation({ status: "CANCELED" }))).toBe(false);
  });
});

describe("elapsedSeconds", () => {
  const now = Date.parse("2026-09-24T10:02:00+09:00");

  it("measures seconds since the given timestamp", () => {
    expect(elapsedSeconds("2026-09-24T10:00:00+09:00", now)).toBe(120);
  });

  it("returns null when there is nothing usable to measure from", () => {
    expect(elapsedSeconds(null, now)).toBeNull();
    expect(elapsedSeconds("not-a-date", now)).toBeNull();
  });

  it("never reports a negative duration when the server clock runs ahead", () => {
    expect(elapsedSeconds("2026-09-24T10:05:00+09:00", now)).toBe(0);
  });
});

describe("formatDuration", () => {
  it("scales the unit to the magnitude", () => {
    expect(formatDuration(0)).toBe("0초");
    expect(formatDuration(45)).toBe("45초");
    expect(formatDuration(95)).toBe("1분 35초");
    expect(formatDuration(3700)).toBe("1시간 1분");
  });

  it("clamps negatives instead of rendering a minus sign", () => {
    expect(formatDuration(-10)).toBe("0초");
  });
});

describe("closedNotice", () => {
  it("uses the close reason when the server told us one", () => {
    expect(closedNotice("WAITING", consultation({ status: "CANCELED", close_reason: "WAITING_TIMEOUT" }))).toBe(
      "대기 시간이 초과되어 상담 요청이 취소되었습니다. 다시 요청해 주세요.",
    );
    expect(closedNotice("CONNECTED", consultation({ status: "ENDED", close_reason: "AGENT_COMPLETED" }))).toBe(
      "상담이 종료되었습니다. 이용해 주셔서 감사합니다.",
    );
    expect(closedNotice("WAITING", consultation({ status: "CANCELED", close_reason: "USER_CANCELED" }))).toBe(
      "상담 요청을 취소했습니다.",
    );
  });

  it("falls back to the previous status when the consultation is simply gone", () => {
    // 활성 상담 조회는 끝난 상담을 돌려주지 않는다. 사유를 모를 때가 정상이다.
    expect(closedNotice("WAITING", null)).toBe("상담 요청이 종료되었습니다. 다시 요청해 주세요.");
    expect(closedNotice("CONNECTED", null)).toBe("상담이 종료되었습니다. 이용해 주셔서 감사합니다.");
  });

  it("never returns an empty string, even with no context at all", () => {
    expect(closedNotice(null, null)).not.toBe("");
  });

  it("ignores a close reason it does not recognize", () => {
    expect(closedNotice("WAITING", consultation({ status: "CANCELED", close_reason: "SOMETHING_NEW" }))).toBe(
      "상담 요청이 종료되었습니다. 다시 요청해 주세요.",
    );
  });
});
