import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GlobalAlertProvider } from "@beaulab/ui-admin";
import { HospitalChatbotMessageSettings } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotMessageSettings";

const { get, put } = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/common/api", () => ({ api: { get, put } }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("메뉴 이동 시 초안을 유지하고 현재 메뉴 값만 서버로 전송한다", async () => {
  const saved = {
    welcome_message: "안녕하세요",
    connection_message: "상담사 {상담원명}입니다",
    macros: [{ shortcut: "확인", content: "확인하겠습니다" }],
  };
  get.mockResolvedValue({ success: true, data: saved });
  put.mockImplementation((_url, payload) => Promise.resolve({ success: true, data: { ...saved, ...payload } }));
  const view = render(
    <GlobalAlertProvider>
      <HospitalChatbotMessageSettings mode="messages" />
    </GlobalAlertProvider>,
  );
  fireEvent.change(await screen.findByLabelText("챗봇 첫 안내"), { target: { value: "새 안내" } });
  const connection = screen.getByLabelText("상담 연결 인사") as HTMLTextAreaElement;
  const insert = screen.getByRole("button", { name: "상담원명 삽입" }) as HTMLButtonElement;
  expect(insert.disabled).toBe(false);
  expect(insert.querySelector("svg")).toBeNull();
  connection.setSelectionRange(connection.value.length, connection.value.length);
  fireEvent.click(insert);
  expect(connection.value).toBe(saved.connection_message + "{상담원명}");
  fireEvent.change(connection, { target: { value: "상담사 입니다" } });
  connection.setSelectionRange(4, 4);
  fireEvent.click(insert);
  expect(connection.value).toBe("상담사 {상담원명}입니다");
  view.rerender(
    <GlobalAlertProvider>
      <HospitalChatbotMessageSettings mode="macros" />
    </GlobalAlertProvider>,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "내용" }), { target: { value: "수정한 답변" } });
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() =>
    expect(put).toHaveBeenCalledWith(expect.any(String), { macros: [{ shortcut: "확인", content: "수정한 답변" }] }),
  );
  await waitFor(() => expect((screen.getByRole("button", { name: "저장" }) as HTMLButtonElement).disabled).toBe(true));
  view.rerender(
    <GlobalAlertProvider>
      <HospitalChatbotMessageSettings mode="messages" />
    </GlobalAlertProvider>,
  );
  expect((screen.getByLabelText("챗봇 첫 안내") as HTMLTextAreaElement).value).toBe("새 안내");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
});
