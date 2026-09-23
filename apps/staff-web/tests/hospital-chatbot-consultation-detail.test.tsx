import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalAlertProvider } from "@beaulab/ui-admin";

/** 상담 상세는 같은 latestKey를 쓴다. 뒤 요청이 앞 요청을 끊는 상황을 흉내 낸다. */
class CanceledError extends Error {
  constructor() {
    super("Canceled");
    this.name = "ApiRequestCanceledError";
  }
}

const get = vi.fn();
const post = vi.fn();

vi.mock("@/lib/common/api", () => ({
  api: { get: (...args: unknown[]) => get(...args), post: (...args: unknown[]) => post(...args) },
  isApiRequestCanceledError: (error: unknown) => error instanceof CanceledError,
}));
vi.mock("@/lib/common/auth/session", () => ({ getSession: () => ({ profile: { id: 5 } }) }));
vi.mock("@/lib/common/realtime", () => ({ realtime: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const consultation = {
  id: 7,
  status: "CONNECTED",
  hospital: { id: 3, name: "뷰랩 병원" },
  requester: { account_hospital_id: 11, name: "홍길동" },
  assigned_staff: { id: 5, name: "김상담" },
  requested_at: "2026-09-24T10:00:00+09:00",
  connected_at: "2026-09-24T10:01:00+09:00",
  ended_at: null,
  canceled_at: null,
  close_reason: null,
  waiting_seconds: 60,
  last_message_at: null,
  last_message_sequence: 0,
  source_page_path: "/dashboard",
};

async function importClient() {
  const module = await import(
    "@/app/(admin)/(pages)/(common)/hospital-chatbot/consultations/[id]/HospitalChatbotConsultationDetailPageClient"
  );
  return module.default;
}

beforeEach(() => {
  get.mockReset();
  post.mockReset();
});
afterEach(cleanup);

describe("상담 상세 첫 로드", () => {
  it("끊긴 요청 때문에 에러 화면을 띄우지 않는다", async () => {
    // StrictMode의 이중 마운트처럼 첫 조회가 끊기고 두 번째가 성공하는 순서다.
    get.mockRejectedValueOnce(new CanceledError())
      .mockResolvedValueOnce({ success: true, data: consultation })
      .mockResolvedValue({ success: true, data: [] });

    const Client = await importClient();
    // StrictMode가 이펙트를 두 번 돌린다. 개발 모드에서 실제로 끊김이 생기는 경로다.
    render(
      <React.StrictMode>
        <GlobalAlertProvider>
          <Client consultationId={7} />
        </GlobalAlertProvider>
      </React.StrictMode>,
    );

    await waitFor(() => expect(screen.getByText("뷰랩 병원")).toBeTruthy());
    expect(screen.queryByText("상담을 불러오지 못했습니다")).toBeNull();
  });

  it("진짜 실패는 그대로 보여 준다", async () => {
    get.mockRejectedValue(new Error("네트워크가 끊겼습니다."));

    const Client = await importClient();
    render(
      <GlobalAlertProvider>
        <Client consultationId={7} />
      </GlobalAlertProvider>,
    );

    await waitFor(() => expect(screen.getByText("상담을 불러오지 못했습니다")).toBeTruthy());
    expect(screen.getByText("네트워크가 끊겼습니다.")).toBeTruthy();
  });
});
