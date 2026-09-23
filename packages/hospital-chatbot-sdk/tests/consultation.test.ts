import { describe, expect, it } from "vitest";

import {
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
