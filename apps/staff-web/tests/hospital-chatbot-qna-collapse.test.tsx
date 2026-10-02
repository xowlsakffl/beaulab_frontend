import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HospitalChatbotQnaTable } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaTable";
import type { HospitalChatbotQnaRow } from "@/lib/hospital-chatbot/qna";

afterEach(cleanup);
beforeEach(() => window.localStorage.clear());

it("화면에 다시 진입해도 접힌 단계를 복원한다", () => {
  board();
  fireEvent.click(screen.getByRole("button", { name: "의료진 펼치기" }));
  cleanup();
  board();
  expect(screen.getByRole("button", { name: "사진 변경 펼치기" })).toBeTruthy();
  expect(screen.queryByText("파일 규격")).toBeNull();
});

it("손상된 저장값이 있어도 목록을 표시한다", () => {
  window.localStorage.setItem("hospital-chatbot:qnas:collapsed:v1", "잘못된 값");
  board();
  expect(screen.getByText("의료진")).toBeTruthy();
  expect(screen.queryByText("사진 변경")).toBeNull();
});

const row = (id: number, question: string, ancestorIds: number[]): HospitalChatbotQnaRow => ({
  id,
  question,
  ancestorIds,
  parentId: ancestorIds.at(-1) ?? null,
  depth: ancestorIds.length + 1,
  answer: "안내 답변",
  status: "ACTIVE",
  sortOrder: 0,
  updatedAt: "2026. 10. 1.",
  folderId: null,
  folderName: "",
  category: "",
});
const rows = [row(1, "의료진", []), row(2, "사진 변경", [1]), row(3, "파일 규격", [1, 2]), row(4, "병의원 정보", [])];
function board(items = rows) {
  const onRowClick = vi.fn();
  render(
    <HospitalChatbotQnaTable
      rows={items}
      toolbar={null}
      treeItems={[]}
      moveDisabled
      onMove={vi.fn()}
      loading={false}
      refreshing={false}
      error={null}
      highlightedRowId={null}
      sortState={{ field: "sort_order", direction: "asc", enabled: true }}
      onToggleSort={vi.fn()}
      onRowClick={onRowClick}
      onDelete={vi.fn()}
    />,
  );
  return onRowClick;
}

it("단계별로 접고 펼치며 하위 접힘 상태와 전체 개수를 유지한다", () => {
  const onRowClick = board();
  expect(screen.queryByText("사진 변경")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "의료진 펼치기" }));
  expect(screen.queryByText("파일 규격")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "의료진 접기" }));
  expect(screen.queryByText("사진 변경")).toBeNull();
  expect(screen.getByText("병의원 정보")).toBeTruthy();
  expect(screen.getByText("총 4개")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "의료진 펼치기" }));
  expect(screen.queryByText("파일 규격")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "사진 변경 펼치기" }));
  expect(screen.getByText("파일 규격")).toBeTruthy();
  expect(onRowClick).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "파일 규격 접기" })).toBeNull();
});

it("필터로 상위 항목이 빠진 질문은 숨기지 않는다", () => {
  board([rows[2]]);
  expect(screen.getByText("파일 규격")).toBeTruthy();
  expect(screen.getByText("총 1개")).toBeTruthy();
});

it("삭제 아이콘은 수정 화면을 열지 않고 순서 컬럼은 표시하지 않는다", () => {
  const onRowClick = board();
  fireEvent.click(screen.getByRole("button", { name: "의료진 삭제" }));
  expect(onRowClick).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "순서" })).toBeNull();
});
