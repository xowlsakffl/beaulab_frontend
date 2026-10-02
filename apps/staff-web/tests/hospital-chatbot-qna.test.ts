import { describe, expect, it } from "vitest";

import {
  DEFAULT_HOSPITAL_CHATBOT_QNA_FORM,
  MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER,
  buildHospitalChatbotQnaPayload,
  buildHospitalChatbotQnaQuery,
  buildHospitalChatbotQnaQueryString,
  normalizeHospitalChatbotQna,
  parseHospitalChatbotQnaTableState,
  validateHospitalChatbotQnaForm,
  qnaValidationMessage,
} from "@/lib/hospital-chatbot/qna";
import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";

describe("hospital chatbot Q&A management", () => {
  it("대분류 필터를 URL과 페이지 조회에 유지한다", () => {
    const state = parseHospitalChatbotQnaTableState(new URLSearchParams("root_id=73&page=2&q=사진"));
    const query = buildHospitalChatbotQnaQuery(state);
    expect(query).toMatchObject({ root_id: 73, page: 2, q: "사진" });
    expect(new URLSearchParams(buildHospitalChatbotQnaQueryString(query)).get("root_id")).toBe("73");
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("root_id=-1")).rootId).toBeNull();
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("root_id=1.5")).rootId).toBeNull();
  });
  it("답변 없는 상위 항목을 등록하고 상위 선택을 서버에 전달한다", () => {
    const form = { ...DEFAULT_HOSPITAL_CHATBOT_QNA_FORM, parentId: 7, question: "의료진 프로필" };
    expect(validateHospitalChatbotQnaForm(form)).toBeNull();
    expect(buildHospitalChatbotQnaPayload(form)).toMatchObject({ parent_id: 7, answer: "" });
    expect(buildHospitalChatbotQnaPayload(form)).not.toHaveProperty("folder_id");
    expect(qnaValidationMessage({ errors: { parent_id: ["하위 항목까지 포함하면 3단계를 초과합니다."] } })).toBe(
      "하위 항목까지 포함하면 3단계를 초과합니다.",
    );
    expect(qnaValidationMessage(null)).toBe("");
  });
  it("uses the existing common staff access permission", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/qnas")).toEqual(["common.access"]);
  });

  it("normalizes API items for the management table", () => {
    const row = normalizeHospitalChatbotQna({
      id: 7,
      folder_id: 11,
      folder_name: " 병의원회원 ",
      category: "  병의원회원 ",
      question: " 비밀번호는 어떻게 변경하나요? ",
      answer: " 계정 메뉴에서 변경해 주세요. ",
      status: "ACTIVE",
      sort_order: 3,
      created_by_staff_id: 1,
      updated_by_staff_id: 2,
      created_at: "2026-09-23T01:00:00Z",
      updated_at: "2026-09-23T02:00:00Z",
    });

    expect(row).toMatchObject({
      id: 7,
      parentId: null,
      question: "비밀번호는 어떻게 변경하나요?",
      answer: "계정 메뉴에서 변경해 주세요.",
      status: "ACTIVE",
      sortOrder: 3,
    });
  });

  it("validates required plain-text fields and a non-negative order", () => {
    expect(validateHospitalChatbotQnaForm(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM)).toBe("질문을 입력해 주세요.");
    expect(
      validateHospitalChatbotQnaForm({
        parentId: 11,
        question: "질문",
        answer: "답변",
        status: "ACTIVE",
        sortOrder: "-1",
      }),
    ).toBe("노출 순서는 0 이상의 정수로 입력해 주세요.");

    expect(
      buildHospitalChatbotQnaPayload({
        parentId: 11,
        question: " 질문 ",
        answer: " 답변 ",
        status: "INACTIVE",
        sortOrder: "12",
      }),
    ).toEqual({
      parent_id: 11,
      question: "질문",
      answer: "답변",
      status: "INACTIVE",
      sort_order: 12,
    });
  });

  it("rejects an empty or out-of-range display order", () => {
    const base = { parentId: 11, question: "질문", answer: "답변", status: "ACTIVE" } as const;

    expect(validateHospitalChatbotQnaForm({ ...base, sortOrder: "  " })).toBe("노출 순서를 입력해 주세요.");
    expect(
      validateHospitalChatbotQnaForm({ ...base, sortOrder: String(MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER + 1) }),
    ).toBe("노출 순서는 4,294,967,295 이하로 입력해 주세요.");
    expect(
      validateHospitalChatbotQnaForm({ ...base, sortOrder: String(MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER) }),
    ).toBeNull();
  });

  it("falls back to the first page when the page query is not a positive integer", () => {
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("page=2.5")).page).toBe(1);
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("page=-3")).page).toBe(1);
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("page=abc")).page).toBe(1);
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("page=4")).page).toBe(4);
  });

  it("drops an unknown status filter instead of forwarding it", () => {
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("status=DELETED")).status).toBe("");
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("status=INACTIVE")).status).toBe("INACTIVE");
  });

  it("restores filters and creates the matching API query", () => {
    const state = parseHospitalChatbotQnaTableState(
      new URLSearchParams("q=비밀번호&folder_id=11&status=ACTIVE&page=2&sort=updated_at&direction=desc"),
    );

    expect(buildHospitalChatbotQnaQuery({ ...state, sortState: state.sortState })).toEqual({
      q: "비밀번호",
      status: "ACTIVE",
      sort: "updated_at",
      direction: "desc",
      per_page: 20,
      page: 2,
    });
  });
});
