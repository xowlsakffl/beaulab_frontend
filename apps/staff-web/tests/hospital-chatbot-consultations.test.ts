import { describe, expect, it } from "vitest";

import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";
import {
  buildHospitalChatbotConsultationQuery,
  canClaim,
  canEnd,
  closeReasonLabel,
  formatWaitingDuration,
  normalizeHospitalChatbotConsultation,
  type HospitalChatbotConsultationApiItem,
} from "@/lib/hospital-chatbot/consultations";

function apiItem(overrides: Partial<HospitalChatbotConsultationApiItem> = {}): HospitalChatbotConsultationApiItem {
  return {
    id: 7,
    status: "WAITING",
    hospital: { id: 3, name: "  뷰랩 병원  " },
    requester: { account_hospital_id: 11, name: "홍길동" },
    assigned_staff: { id: null, name: null },
    requested_at: "2026-09-24T10:00:00+09:00",
    connected_at: null,
    ended_at: null,
    canceled_at: null,
    close_reason: null,
    waiting_seconds: 95,
    last_message_at: null,
    last_message_sequence: 0,
    source_page_path: "/dashboard",
    ...overrides,
  };
}

describe("hospital chatbot consultations", () => {
  it("keeps the staff route reachable with the existing common permission", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/consultations")).toEqual(["common.access"]);
  });

  it("normalizes an API row and trims the hospital name", () => {
    const row = normalizeHospitalChatbotConsultation(apiItem());

    expect(row.hospitalName).toBe("뷰랩 병원");
    expect(row.statusLabel).toBe("대기");
    expect(row.statusColor).toBe("warning");
    expect(row.waitingLabel).toBe("1분 35초");
    expect(row.assignedStaffName).toBe("-");
  });

  it("falls back to the hospital id when the snapshot name is missing", () => {
    const row = normalizeHospitalChatbotConsultation(apiItem({ hospital: { id: 42, name: null } }));

    expect(row.hospitalName).toBe("병원 #42");
  });

  it("shows the connect button only while waiting", () => {
    const waiting = normalizeHospitalChatbotConsultation(apiItem());
    const connected = normalizeHospitalChatbotConsultation(
      apiItem({ status: "CONNECTED", assigned_staff: { id: 5, name: "김상담" } }),
    );

    expect(canClaim(waiting)).toBe(true);
    expect(canClaim(connected)).toBe(false);
  });

  it("lets only the assigned agent end a connected consultation", () => {
    const connected = normalizeHospitalChatbotConsultation(
      apiItem({ status: "CONNECTED", assigned_staff: { id: 5, name: "김상담" } }),
    );

    expect(canEnd(connected, 5)).toBe(true);
    expect(canEnd(connected, 6)).toBe(false);
    expect(canEnd(connected, null)).toBe(false);
  });

  it("translates close reason codes into Korean labels", () => {
    expect(closeReasonLabel("WAITING_TIMEOUT")).toBe("대기 시간 초과");
    expect(closeReasonLabel(null)).toBeNull();
    // 모르는 코드는 그대로 보여준다. 화면이 비어 버리는 것보다 낫다.
    expect(closeReasonLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("formats waiting durations by magnitude", () => {
    expect(formatWaitingDuration(0)).toBe("0초");
    expect(formatWaitingDuration(45)).toBe("45초");
    expect(formatWaitingDuration(95)).toBe("1분 35초");
    expect(formatWaitingDuration(3700)).toBe("1시간 1분");
    expect(formatWaitingDuration(null)).toBe("-");
    expect(formatWaitingDuration(-5)).toBe("-");
  });

  it("serializes the status filter the way the backend parses it", () => {
    expect(buildHospitalChatbotConsultationQuery({ status: ["WAITING", "CONNECTED"], page: 2 })).toEqual({
      status: "WAITING,CONNECTED",
      page: 2,
    });
  });
});

