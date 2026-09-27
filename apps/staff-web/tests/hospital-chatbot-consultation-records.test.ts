import { describe, expect, it } from "vitest";

import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";
import {
  buildRecordExportPath,
  buildRecordQuery,
  emptyRecordFilters,
  recordExportFileName,
  validateRecordExport,
  type HospitalChatbotRecordFilters,
} from "@/lib/hospital-chatbot/consultation-records";
import { formatDurationLabel, normalizeHospitalChatbotConsultation } from "@/lib/hospital-chatbot/consultations";

function filters(overrides: Partial<HospitalChatbotRecordFilters> = {}): HospitalChatbotRecordFilters {
  return { ...emptyRecordFilters("2026-09-01", "2026-09-27"), ...overrides };
}

describe("기록 조회 쿼리", () => {
  it("빈 값은 보내지 않는다", () => {
    // 빈 문자열을 넘기면 서버가 "필터가 있다"로 읽어 아무것도 안 나온다.
    expect(buildRecordQuery(filters())).toEqual({
      from: "2026-09-01",
      to: "2026-09-27",
      status: "ENDED,CANCELED",
      sort: "recent",
      page: 1,
    });
  });

  it("채운 값만 실어 보내고 공백은 떼어 낸다", () => {
    const query = buildRecordQuery(
      filters({ requester: "  홍길동  ", hospitalId: "12", consultationId: "137", assignedStaffId: "5" }),
      3,
    );

    expect(query).toMatchObject({
      requester: "홍길동",
      hospital_id: "12",
      consultation_id: "137",
      assigned_staff_id: "5",
      page: 3,
    });
  });

  it("상태를 전부 끄면 기록 기본값으로 되돌린다", () => {
    // 빈 값으로 보내면 서버가 대기·진행으로 되돌린다. 기록 화면에서는 늘 명시한다.
    expect(buildRecordQuery(filters({ status: [] })).status).toBe("ENDED,CANCELED");
  });

  it("최신순을 항상 붙인다", () => {
    // 붙이지 않으면 서버 기본값인 대기 목록 순서로 나온다. 기록은 최근 것부터다.
    expect(buildRecordQuery(filters()).sort).toBe("recent");
  });
});

describe("내보내기", () => {
  it("목록과 같은 조건을 쓰되 page는 뺀다", () => {
    const path = buildRecordExportPath(filters({ requester: "홍길동" }));

    expect(path.startsWith("/hospital-chatbot/consultations/export?")).toBe(true);

    const params = new URLSearchParams(path.split("?")[1]);
    expect(params.get("from")).toBe("2026-09-01");
    expect(params.get("to")).toBe("2026-09-27");
    expect(params.get("status")).toBe("ENDED,CANCELED");
    expect(params.get("requester")).toBe("홍길동");
    // 조건에 맞는 전부를 받는다. 한 페이지만 받으면 내보내기가 아니다.
    expect(params.has("page")).toBe(false);
  });

  it("파일 이름에 기간을 담는다", () => {
    expect(recordExportFileName(filters())).toBe("상담기록_2026-09-01_2026-09-27.csv");
  });

  it("화면에서 막을 수 있는 것만 막는다", () => {
    expect(validateRecordExport(filters())).toBeNull();
    expect(validateRecordExport(filters({ from: "" }))).not.toBeNull();
    expect(validateRecordExport(filters({ from: "2026-09-27", to: "2026-09-01" }))).not.toBeNull();
  });
});

describe("formatDurationLabel", () => {
  it("크기에 따라 단위를 줄인다", () => {
    expect(formatDurationLabel(0)).toBe("0초");
    expect(formatDurationLabel(45)).toBe("45초");
    expect(formatDurationLabel(95)).toBe("1분 35초");
    expect(formatDurationLabel(3780)).toBe("1시간 3분");
  });

  it("연결되지 않은 상담은 값이 없다", () => {
    // 0초로 보여 주면 "바로 끝난 상담"과 구분되지 않는다.
    expect(formatDurationLabel(null)).toBe("-");
    expect(formatDurationLabel(-5)).toBe("-");
  });
});

describe("기록 행", () => {
  const base = {
    id: 7,
    status: "ENDED" as const,
    hospital: { id: 3, name: "뷰랩 병원" },
    requester: { account_hospital_id: 11, name: "홍길동" },
    assigned_staff: { id: 5, name: "김상담" },
    requested_at: "2026-09-24T10:00:00+09:00",
    connected_at: "2026-09-24T10:01:00+09:00",
    ended_at: "2026-09-24T10:11:00+09:00",
    canceled_at: null,
    close_reason: "AGENT_COMPLETED",
    waiting_seconds: 60,
    duration_seconds: 600,
    last_message_at: null,
    last_message_sequence: 0,
    source_page_path: null,
  };

  it("연결·종료 시각과 상담 시간을 채운다", () => {
    const row = normalizeHospitalChatbotConsultation(base);

    expect(row.durationLabel).toBe("10분 0초");
    expect(row.connectedAt).not.toBe("-");
    expect(row.closedAt).not.toBe("-");
    expect(row.closeReason).toBe("상담원 종료");
  });

  it("취소된 상담은 취소 시각을 끝난 시각으로 쓴다", () => {
    const row = normalizeHospitalChatbotConsultation({
      ...base,
      status: "CANCELED",
      connected_at: null,
      ended_at: null,
      canceled_at: "2026-09-24T10:05:00+09:00",
      close_reason: "USER_CANCELED",
      duration_seconds: null,
    });

    expect(row.connectedAt).toBe("-");
    expect(row.closedAt).not.toBe("-");
    expect(row.durationLabel).toBe("-");
    expect(row.closeReason).toBe("사용자 취소");
  });

  it("사용자가 직접 종료한 상담의 사유도 한국어로 읽힌다", () => {
    const row = normalizeHospitalChatbotConsultation({ ...base, close_reason: "USER_ENDED" });

    expect(row.closeReason).toBe("사용자 종료");
  });
});

describe("라우팅", () => {
  it("기록 화면은 기존 공통 권한으로 열린다", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/consultation-records")).toEqual(["common.access"]);
  });
});
