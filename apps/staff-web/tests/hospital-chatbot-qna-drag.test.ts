import { describe, expect, it } from "vitest";
import { keyboardQnaMove, resolveQnaMove } from "@/lib/hospital-chatbot/qna-drag";
import { parseHospitalChatbotQnaTableState, type HospitalChatbotQnaTreeItem } from "@/lib/hospital-chatbot/qna";

const item = (id: number, parent_id: number | null, ancestor_ids: number[]): HospitalChatbotQnaTreeItem => ({
  id,
  parent_id,
  ancestor_ids,
  depth: ancestor_ids.length + 1,
  question: `질문 ${id}`,
  status: "ACTIVE",
});
const tree = [
  item(1, null, []),
  item(2, 1, [1]),
  item(3, 2, [1, 2]),
  item(4, 1, [1]),
  item(5, null, []),
  item(6, null, []),
];

describe("Q&A 계층 이동", () => {
  it("같은 상위 항목에서 순서를 바꾸고 제자리 이동은 무시한다", () => {
    expect(resolveQnaMove(tree, 6, 1, "before")).toEqual({ parent_id: null, position: 0 });
    expect(resolveQnaMove(tree, 1, 5, "after")).toEqual({ parent_id: null, position: 1 });
    expect(resolveQnaMove(tree, 1, 5, "before")).toBeNull();
  });
  it("하위 항목을 포함해 3단계 초과와 순환 연결을 막는다", () => {
    expect(resolveQnaMove(tree, 1, 5, "into")).toBeNull();
    expect(resolveQnaMove(tree, 1, 3, "after")).toBeNull();
    expect(resolveQnaMove(tree, 6, 3, "into")).toBeNull();
    expect(resolveQnaMove(tree, 2, 5, "into")).toEqual({ parent_id: 5, position: 0 });
  });
  it("키보드로 들여쓰기, 내어쓰기와 순서를 바꾼다", () => {
    expect(keyboardQnaMove(tree, 3, "ArrowLeft")).toEqual({ parent_id: 1, position: 1 });
    expect(keyboardQnaMove(tree, 6, "ArrowRight")).toEqual({ parent_id: 5, position: 0 });
    expect(keyboardQnaMove(tree, 4, "ArrowUp")).toEqual({ parent_id: 1, position: 0 });
    expect(keyboardQnaMove(tree, 1, "ArrowUp")).toBeNull();
  });
  it("다중 노출 상태를 URL에서 복원한다", () => {
    expect(parseHospitalChatbotQnaTableState(new URLSearchParams("status=INACTIVE,ACTIVE,INVALID")).status).toBe(
      "ACTIVE,INACTIVE",
    );
  });
});
