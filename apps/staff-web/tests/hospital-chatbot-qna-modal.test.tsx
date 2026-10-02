import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HospitalChatbotQnaModal } from "@/components/hospital-chatbot/qna/HospitalChatbotQnaModal";
import { DEFAULT_HOSPITAL_CHATBOT_QNA_FORM } from "@/lib/hospital-chatbot/qna";

afterEach(cleanup);

it("계층 목록에서 상위 항목을 검색해 한 번에 선택하고 폼에는 삭제·순서 입력을 표시하지 않는다", () => {
  function Form() {
    const [form, setForm] = React.useState(DEFAULT_HOSPITAL_CHATBOT_QNA_FORM);
    return (
      <HospitalChatbotQnaModal
        isOpen
        mode="edit"
        form={form}
        onChange={setForm}
        submitting={false}
        error={null}
        treeLoading={false}
        treeError={null}
        onReloadTree={vi.fn()}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        parentOptions={[
          { id: 1, parent_id: null, depth: 1, ancestor_ids: [], question: "의료진", status: "ACTIVE" },
          { id: 2, parent_id: 1, depth: 2, ancestor_ids: [1], question: "사진 변경", status: "ACTIVE" },
        ]}
      />
    );
  }
  render(<Form />);
  expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
  expect(screen.queryByLabelText("노출 순서")).toBeNull();
  fireEvent.click(screen.getByLabelText("상위 항목"));
  fireEvent.change(screen.getByLabelText("상위 항목 검색"), { target: { value: "사진" } });
  fireEvent.click(screen.getByRole("button", { name: "사진 변경" }));
  expect(screen.getByLabelText("상위 항목").textContent).toContain("사진 변경");
  expect(screen.queryByLabelText("상위 항목 검색")).toBeNull();
  fireEvent.click(screen.getByLabelText("상위 항목"));
  fireEvent.keyDown(screen.getByLabelText("상위 항목 검색"), { key: "Escape" });
  expect(screen.queryByLabelText("상위 항목 검색")).toBeNull();
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("상위 항목"));
  fireEvent.click(screen.getByRole("group", { name: "상위 항목 목록" }).querySelector("button")!);
  expect(screen.getByLabelText("상위 항목").textContent).toContain("최상위에 등록");
});
