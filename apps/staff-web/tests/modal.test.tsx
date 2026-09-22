import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Modal, ModalTitle, ModalDescription } from "@beaulab/ui-admin/components/ui";

beforeEach(() => {
  // JSDOM has no layout; give visible elements a rectangle for the focus filter.
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function () {
    return [{ width: 10, height: 10 }] as unknown as DOMRectList;
  });
});
afterEach(cleanup);
function Fixture() {
  const [open, setOpen] = React.useState(false);
  const [child, setChild] = React.useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>열기</button>
      <Modal isOpen={open} onClose={() => setOpen(false)}>
        <ModalTitle>부모 대화상자</ModalTitle>
        <ModalDescription>설명</ModalDescription>
        <button onClick={() => setChild(true)}>자식 열기</button>
        <button>마지막</button>
        <Modal isOpen={child} onClose={() => setChild(false)}>
          <ModalTitle>자식 대화상자</ModalTitle>
          <button>자식 버튼</button>
        </Modal>
      </Modal>
    </>
  );
}
it("names the dialog, traps keyboard focus, and restores the trigger", async () => {
  const user = userEvent.setup();
  render(<Fixture />);
  const trigger = screen.getByRole("button", { name: "열기" });
  await user.click(trigger);
  await waitFor(() => expect(screen.getByRole("dialog", { name: "부모 대화상자" })).toBeTruthy());
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "닫기" }));
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "마지막" }));
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "닫기" }));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
it("closes only the top dialog and preserves the parent's scroll lock", async () => {
  document.body.style.overflow = "scroll";
  const user = userEvent.setup();
  render(
    <React.StrictMode>
      <Fixture />
    </React.StrictMode>,
  );
  await user.click(screen.getByRole("button", { name: "열기" }));
  const trigger = screen.getByRole("button", { name: "자식 열기" });
  await user.click(trigger);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "자식 대화상자" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "부모 대화상자" })).toBeTruthy();
  expect(document.activeElement).toBe(trigger);
  expect(document.body.style.overflow).toBe("hidden");
  await user.keyboard("{Escape}");
  expect(document.body.style.overflow).toBe("scroll");
});
