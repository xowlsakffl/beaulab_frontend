import React from "react";
import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GlobalAlertProvider, useGlobalAlert } from "@beaulab/ui-admin";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
function Trigger() {
  const { showAlert } = useGlobalAlert();
  return (
    <button
      onClick={() =>
        showAlert({ id: "test", variant: "success", title: "저장 완료", message: "변경 내용을 저장했습니다." })
      }
    >
      알림 표시
    </button>
  );
}
it("우측 하단 알림은 같은 ID를 중복 표시하지 않고 닫기와 자동 해제를 유지한다", () => {
  vi.useFakeTimers();
  render(
    <GlobalAlertProvider>
      <Trigger />
    </GlobalAlertProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "알림 표시" }));
  fireEvent.click(screen.getByRole("button", { name: "알림 표시" }));
  expect(screen.getAllByText("저장 완료")).toHaveLength(1);
  expect(document.querySelector('[aria-live="polite"]')?.className).toContain("right-4");
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  expect(screen.queryByText("저장 완료")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "알림 표시" }));
  act(() => vi.advanceTimersByTime(5000));
  expect(screen.queryByText("저장 완료")).toBeNull();
});
