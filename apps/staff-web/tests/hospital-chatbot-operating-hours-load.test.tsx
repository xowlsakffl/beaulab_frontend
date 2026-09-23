import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GlobalAlertProvider } from "@beaulab/ui-admin";

/** 운영시간 화면도 상담 상세와 같은 latestKey 취소 경로를 탄다. */
class CanceledError extends Error {
  constructor() {
    super("Canceled");
    this.name = "ApiRequestCanceledError";
  }
}

const get = vi.fn();

vi.mock("@/lib/common/api", () => ({
  api: { get: (...args: unknown[]) => get(...args), put: vi.fn() },
  isApiRequestCanceledError: (error: unknown) => error instanceof CanceledError,
}));

const settings = {
  configured: true,
  timezone: "Asia/Seoul",
  is_force_closed: false,
  force_closed_reason: null,
  weekly_schedule: Array.from({ length: 7 }, (_, index) => ({
    day_of_week: index,
    is_open: true,
    open_time: "09:00",
    close_time: "18:00",
  })),
  closure_dates: [],
};

beforeEach(() => get.mockReset());
afterEach(cleanup);

it("끊긴 첫 요청 때문에 에러 화면을 띄우지 않는다", async () => {
  // StrictMode의 이중 마운트처럼 첫 조회가 끊기고 두 번째가 성공하는 순서다.
  get.mockRejectedValueOnce(new CanceledError()).mockResolvedValue({ success: true, data: settings });

  const { default: Client } = await import(
    "@/app/(admin)/(pages)/(common)/hospital-chatbot/operating-hours/HospitalChatbotOperatingHoursPageClient"
  );

  render(
    <React.StrictMode>
      <GlobalAlertProvider>
        <Client />
      </GlobalAlertProvider>
    </React.StrictMode>,
  );

  await waitFor(() => expect(screen.queryByLabelText("운영시간 설정 불러오는 중")).toBeNull());
  expect(screen.queryByText("운영시간 설정을 불러오지 못했습니다")).toBeNull();
});
