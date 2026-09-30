import { describe, expect, it } from "vitest";

import {
  DEFAULT_HOSPITAL_CHATBOT_QNA_FORM,
  MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER,
  buildHospitalChatbotQnaPayload,
  buildHospitalChatbotQnaQuery,
  normalizeHospitalChatbotQna,
  parseHospitalChatbotQnaTableState,
  validateHospitalChatbotQnaForm,
} from "@/lib/hospital-chatbot/qna";
import { getStaticRoutePermissions } from "@/lib/common/routing/route-permissions";

describe("hospital chatbot Q&A management", () => {
  it("uses the existing common staff access permission", () => {
    expect(getStaticRoutePermissions("/hospital-chatbot/qnas")).toEqual(["common.access"]);
  });

  it("normalizes API items for the management table", () => {
    const row = normalizeHospitalChatbotQna({
      id: 7,
      folder_id: 11,
      folder_name: " 병원회원 ",
      category: "  병원회원 ",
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
      folderId: 11,
      question: "비밀번호는 어떻게 변경하나요?",
      answer: "계정 메뉴에서 변경해 주세요.",
      status: "ACTIVE",
      sortOrder: 3,
    });
  });

  it("validates required plain-text fields and a non-negative order", () => {
    expect(validateHospitalChatbotQnaForm(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM)).toBe("폴더를 선택해 주세요.");
    expect(
      validateHospitalChatbotQnaForm({
        folderId: 11,
        question: "질문",
        answer: "답변",
        status: "ACTIVE",
        sortOrder: "-1",
      }),
    ).toBe("노출 순서는 0 이상의 정수로 입력해 주세요.");

    expect(
      buildHospitalChatbotQnaPayload({
        folderId: 11,
        question: " 질문 ",
        answer: " 답변 ",
        status: "INACTIVE",
        sortOrder: "12",
      }),
    ).toEqual({
      folder_id: 11,
      question: "질문",
      answer: "답변",
      status: "INACTIVE",
      sort_order: 12,
    });
  });

  it("rejects an empty or out-of-range display order", () => {
    const base = { folderId: 11, question: "질문", answer: "답변", status: "ACTIVE" } as const;

    expect(validateHospitalChatbotQnaForm({ ...base, sortOrder: "  " })).toBe("노출 순서를 입력해 주세요.");
    expect(validateHospitalChatbotQnaForm({ ...base, sortOrder: String(MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER + 1) })).toBe(
      "노출 순서는 4,294,967,295 이하로 입력해 주세요.",
    );
    expect(validateHospitalChatbotQnaForm({ ...base, sortOrder: String(MAX_HOSPITAL_CHATBOT_QNA_SORT_ORDER) })).toBeNull();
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
      folder_id: 11,
      status: "ACTIVE",
      sort: "updated_at",
      direction: "desc",
      per_page: 20,
      page: 2,
    });
  });
});
