import { describe, expect, it } from "vitest";

import { STATIC_ADMIN_ROUTE_PERMISSIONS, getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";
import {
  buildManageQuery,
  buildManageQueryString,
  defaultManageFilters,
  manageConsultationPath,
  manageTabForStatus,
  parseManageState,
  type HospitalChatbotManageState,
} from "@/lib/hospital-chatbot/consultation-manage";

function state(overrides: Partial<HospitalChatbotManageState> = {}): HospitalChatbotManageState {
  return { tab: "all", filters: defaultManageFilters(), page: 1, selectedId: null, ...overrides };
}

describe("상담 관리 화면 상태", () => {
  it("병의원 검색은 유지하고 내 담당은 유지하고 종료 사유는 URL에서 복원하지 않는다", () => {
    const original = state({
      tab: "ended",
      filters: { ...defaultManageFilters(), q: "0", mine: true, closeReason: "USER_CANCELED" },
    });
    expect(buildManageQuery(original)).toMatchObject({ q: "0", mine: "1", close_reason: "USER_CANCELED" });
    expect(parseManageState(new URLSearchParams(buildManageQueryString(original))).filters).toMatchObject({
      q: "0",
      mine: true,
      closeReason: "",
    });
  });

  it("상담 기록 경로는 사라지고 상담 관리 하나만 남는다", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/consultations")).toEqual(["common.access"]);
    expect("/hospital-chatbot/consultation-records" in STATIC_ADMIN_ROUTE_PERMISSIONS).toBe(false);
  });

  it("기본 상태는 URL에 아무것도 남기지 않는다", () => {
    expect(buildManageQueryString(state())).toBe("");
  });

  it("탭이 상태와 정렬을 정한다", () => {
    expect(buildManageQuery(state())).toMatchObject({ status: "WAITING,CONNECTED,ENDED,CANCELED", sort: "manage" });
    expect(buildManageQuery(state({ tab: "ended", filters: defaultManageFilters() }))).toMatchObject({
      status: "ENDED",
      sort: "manage",
    });
  });

  it("모든 범위는 기간 제한 없이 시작한다", () => {
    expect(defaultManageFilters().from).toBe("");
    const closed = defaultManageFilters();
    expect(closed.from).toBe("");
    expect(closed.from <= closed.to).toBe(true);
  });

  it("탭·조건·페이지·열어 둔 상담이 URL을 오간다", () => {
    const original = state({
      tab: "ended",
      filters: { ...defaultManageFilters(), requester: "홍길동", hospitalId: "12" },
      page: 3,
      selectedId: 137,
    });

    const restored = parseManageState(new URLSearchParams(buildManageQueryString(original)));

    expect(restored).toEqual(original);
  });

  it("빈 값과 0은 URL에 싣지 않는다", () => {
    const query = buildManageQueryString(state({ filters: { ...defaultManageFilters(), hospitalId: "0" } }));
    expect(query).toBe("");
  });

  it("모르는 탭과 이상한 숫자는 기본값으로 돌린다", () => {
    const restored = parseManageState(new URLSearchParams("tab=weird&page=-2&id=abc"));
    expect(restored.tab).toBe("all");
    expect(restored.page).toBe(1);
    expect(restored.selectedId).toBeNull();
  });

  it("상태마다 그 상담이 보이는 가장 좁은 탭이 있다", () => {
    expect(manageTabForStatus("WAITING")).toBe("waiting");
    expect(manageTabForStatus("CONNECTED")).toBe("connected");
    expect(manageTabForStatus("ENDED")).toBe("ended");
    expect(manageTabForStatus("CANCELED")).toBe("canceled");
  });

  it("옛 상세 주소는 같은 상담을 연 관리 화면으로 간다", () => {
    expect(manageConsultationPath(137)).toBe("/hospital-chatbot/consultations?id=137");
  });
});
