import { describe, expect, it } from "vitest";

import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";
import {
  DEFAULT_RECORD_STATUSES,
  buildRecordExportPath,
  buildRecordQuery,
  buildRecordQueryString,
  emptyRecordFilters,
  parseRecordTableState,
  recordExportFileName,
  validateRecordExport,
  type HospitalChatbotRecordFilters,
} from "@/lib/hospital-chatbot/consultation-records";
import {
  formatDurationLabel,
  formatWaitingDuration,
  normalizeHospitalChatbotConsultation,
} from "@/lib/hospital-chatbot/consultations";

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

  it("ID 칸에 0을 쳐도 서버로 보내지 않는다", () => {
    // 서버는 ID에 min:1을 걸어 둔다. 0을 흘려보내면 목록이 비는 게 아니라 422가 난다.
    const query = buildRecordQuery(filters({ hospitalId: "0", consultationId: "0", assignedStaffId: "0" }));

    expect(query).not.toHaveProperty("hospital_id");
    expect(query).not.toHaveProperty("consultation_id");
    expect(query).not.toHaveProperty("assigned_staff_id");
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
    // 종료 시각이 비어 있어도 취소 시각을 끝난 시각으로 읽어야 한다.
    expect(
      normalizeHospitalChatbotConsultation({
        ...base,
        status: "CANCELED",
        ended_at: "",
        canceled_at: "2026-09-24T10:05:00+09:00",
      }).closedAt,
    ).not.toBe("-");
    expect(row.durationLabel).toBe("-");
    expect(row.closeReason).toBe("사용자 취소");
  });

  it("사용자가 직접 종료한 상담의 사유도 한국어로 읽힌다", () => {
    const row = normalizeHospitalChatbotConsultation({ ...base, close_reason: "USER_ENDED" });

    expect(row.closeReason).toBe("사용자 종료");
  });
});

describe("조건을 URL에 싣는다", () => {
  it("검색 조건이 쿼리스트링으로 나갔다가 그대로 돌아온다", () => {
    const applied = filters({ requester: "홍길동", hospitalId: "12", assignedStaffId: "5", status: ["ENDED"] });

    const restored = parseRecordTableState(new URLSearchParams(buildRecordQueryString(applied, 3)), filters());

    // 상세로 나갔다 돌아와도 조건이 살아 있어야 한다(PRD ADM-S05).
    expect(restored.filters).toEqual(applied);
    expect(restored.page).toBe(3);
  });

  it("기본값은 URL을 어지럽히지 않는다", () => {
    const params = new URLSearchParams(buildRecordQueryString(filters(), 1));

    expect(params.has("page")).toBe(false);
    // sort는 이 화면에서 늘 recent다. 사용자가 고르는 값이 아니다.
    expect(params.has("sort")).toBe(false);
  });

  it("모르는 상태값만 들어오면 기본값으로 되돌린다", () => {
    const restored = parseRecordTableState(new URLSearchParams("status=BOGUS,NOPE"), filters());

    // 빈 목록을 보여 주느니 손대지 않은 것으로 본다.
    expect(restored.filters.status).toEqual(DEFAULT_RECORD_STATUSES);
  });

  it("아는 상태만 골라 남긴다", () => {
    const restored = parseRecordTableState(new URLSearchParams("status=ENDED,BOGUS,WAITING"), filters());

    expect(restored.filters.status).toEqual(["ENDED", "WAITING"]);
  });

  it("쪽수가 이상하면 1페이지로 본다", () => {
    expect(parseRecordTableState(new URLSearchParams("page=0"), filters()).page).toBe(1);
    expect(parseRecordTableState(new URLSearchParams("page=-3"), filters()).page).toBe(1);
    expect(parseRecordTableState(new URLSearchParams("page=abc"), filters()).page).toBe(1);
  });
});

describe("기본 상태 배열", () => {
  it("호출마다 새 배열을 준다", () => {
    const first = emptyRecordFilters("2026-09-01", "2026-09-27");
    const second = emptyRecordFilters("2026-09-01", "2026-09-27");

    // 모듈 상수를 참조로 나눠 주면 한 곳의 실수가 전 화면을 오염시킨다.
    expect(first.status).not.toBe(second.status);
    expect(first.status).not.toBe(DEFAULT_RECORD_STATUSES);
    expect(first.status).toEqual(DEFAULT_RECORD_STATUSES);
  });
});

describe("표기", () => {
  it("상담 시간과 대기 시간은 같은 규칙을 쓴다", () => {
    // 같은 목록에서 나란히 보이는 두 열이라 표기가 갈라지면 안 된다.
    expect(formatDurationLabel).toBe(formatWaitingDuration);
  });
});

describe("라우팅", () => {
  it("기록 화면은 기존 공통 권한으로 열린다", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/consultation-records")).toEqual(["common.access"]);
  });
});
