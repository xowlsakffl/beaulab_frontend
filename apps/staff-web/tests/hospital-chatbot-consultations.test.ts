import { describe, expect, it } from "vitest";

import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";
import {
  buildHospitalChatbotConsultationQuery,
  canClaim,
  canEnd,
  closeReasonLabel,
  formatMessageTime,
  formatWaitingDuration,
  lastSequenceOf,
  mergeMessages,
  normalizeHospitalChatbotConsultation,
  normalizeHospitalChatbotMessage,
  randomClientMessageId,
  type HospitalChatbotConsultationApiItem,
} from "@/lib/hospital-chatbot/consultations";

function apiItem(overrides: Partial<HospitalChatbotConsultationApiItem> = {}): HospitalChatbotConsultationApiItem {
  return {
    id: 7,
    status: "WAITING",
    hospital: { id: 3, name: "  뷰랩 병의원  " },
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

    expect(row.hospitalName).toBe("뷰랩 병의원");
    expect(row.statusLabel).toBe("대기");
    expect(row.statusColor).toBe("warning");
    expect(row.waitingLabel).toBe("1분 35초");
    expect(row.assignedStaffName).toBe("-");
  });

  it("falls back to the hospital id when the snapshot name is missing", () => {
    const row = normalizeHospitalChatbotConsultation(apiItem({ hospital: { id: 42, name: null } }));

    expect(row.hospitalName).toBe("병의원 #42");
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

  it("맥락 Q&A는 질문이 있을 때만 남긴다", () => {
    const withContext = normalizeHospitalChatbotConsultation(
      apiItem({ context_qna: { id: 3, question: "  가입 승인은 얼마나 걸리나요?  ", answer: "1~2일" } }),
    );
    expect(withContext.contextQna).toEqual({ question: "가입 승인은 얼마나 걸리나요?", answer: "1~2일" });

    // 맥락 없이 바로 부른 상담이 더 흔하다. 빈 카드를 그리면 안 된다.
    expect(normalizeHospitalChatbotConsultation(apiItem()).contextQna).toBeNull();
    expect(
      normalizeHospitalChatbotConsultation(apiItem({ context_qna: { id: 3, question: "   ", answer: "답" } }))
        .contextQna,
    ).toBeNull();

    // 답변만 비면 질문은 그대로 보여 준다.
    expect(
      normalizeHospitalChatbotConsultation(apiItem({ context_qna: { id: 3, question: "질문", answer: null } }))
        .contextQna,
    ).toEqual({ question: "질문", answer: null });
  });

  it("serializes the status filter the way the backend parses it", () => {
    expect(buildHospitalChatbotConsultationQuery({ status: ["WAITING", "CONNECTED"], page: 2 })).toEqual({
      status: "WAITING,CONNECTED",
      page: 2,
    });
  });
});


describe("상담 메시지", () => {
  const base = {
    id: 1,
    consultation_id: 7,
    sender_name: "김상담",
    client_message_id: null,
    message_type: "TEXT",
    created_at: "2026-09-24T10:01:10+09:00",
  } as const;

  it("상담원 화면에서는 AGENT가 내 쪽이다", () => {
    const mine = normalizeHospitalChatbotMessage({ ...base, sequence: 1, sender_type: "AGENT", content: "네" });
    const theirs = normalizeHospitalChatbotMessage({
      ...base,
      sequence: 2,
      sender_type: "HOSPITAL_USER",
      content: "문의합니다",
    });

    expect(mine.mine).toBe(true);
    expect(theirs.mine).toBe(false);
  });

  it("순번으로 중복을 거르고 정렬해 합친다", () => {
    const first = normalizeHospitalChatbotMessage({ ...base, sequence: 1, sender_type: "AGENT", content: "하나" });
    const second = normalizeHospitalChatbotMessage({ ...base, sequence: 2, sender_type: "AGENT", content: "둘" });
    const third = normalizeHospitalChatbotMessage({ ...base, sequence: 3, sender_type: "AGENT", content: "셋" });

    // 실시간과 재조회가 같은 메시지를 줘도 한 번만 남아야 한다.
    const merged = mergeMessages([second, first], [first, third]);

    expect(merged.map((message) => message.sequence)).toEqual([1, 2, 3]);
    expect(lastSequenceOf(merged)).toBe(3);
  });

  it("메시지가 없으면 마지막 순번은 0이다", () => {
    expect(lastSequenceOf([])).toBe(0);
  });

  it("시각을 파싱할 수 없으면 라벨을 비운다", () => {
    expect(formatMessageTime(null)).toBe("");
    expect(formatMessageTime("not-a-date")).toBe("");
    expect(formatMessageTime("2026-09-24T10:05:00+09:00")).not.toBe("");
  });
});

describe("randomClientMessageId", () => {
  it("crypto.randomUUID가 없어도 키를 만든다", () => {
    // LAN 주소처럼 secure context가 아닌 곳에서는 randomUUID가 없다.
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });

    try {
      const id = randomClientMessageId();
      expect(id).not.toBe("");
      expect(randomClientMessageId()).not.toBe(id);
    } finally {
      Object.defineProperty(globalThis, "crypto", { value: original, configurable: true });
    }
  });
});
