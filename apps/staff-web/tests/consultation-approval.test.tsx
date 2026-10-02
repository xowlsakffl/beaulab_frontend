import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiRequestTimeoutError } from "@beaulab/api-client/web";
import ConsultationDetail from "@/components/remote-consultation/ConsultationDetail";

const { get, post, patch, remove, showAlert, push } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  showAlert: vi.fn(),
  push: vi.fn(),
}));
vi.mock("@/lib/common/api", () => ({
  api: { get, post, patch, delete: remove },
  isApiRequestCanceledError: () => false,
}));
vi.mock("@/lib/common/auth/session", () => ({
  getSession: () => ({ auth: { permissions: ["beaulab.remote_consultation.approve"] } }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@beaulab/ui-admin", async (original) => ({
  ...(await original<object>()),
  useGlobalAlert: () => ({ showAlert }),
}));

const detail = {
  id: 1,
  name: "테스트",
  gender: "FEMALE",
  birth_date: "2000-01-01",
  phone: "010-0000-0000",
  approval_status: "PENDING",
  categories: [],
  images: [],
  requested_hospitals: [],
  quotes: [],
  special_conditions: [],
  height_cm: null,
  budget_amount: null,
  assigned_count: 0,
  answer_count: 0,
};
beforeEach(() => {
  get.mockReset();
  post.mockReset();
  patch.mockReset();
  remove.mockReset();
  push.mockReset();
  showAlert.mockReset();
});
afterEach(cleanup);

it.each(["WAITING", "ANSWERED"])("only navigates to completed consultation quotes (%s)", async (status) => {
  const quote = {
    id: 8,
    hospital_name: "클릭 병의원",
    status,
    selection_type: "SELECTED",
    matched_categories: [],
    quoted_categories: [],
    recommended_events: [],
    total_amount: null,
    answered_at: null,
  };
  get.mockResolvedValue({ success: true, data: { ...detail, quotes: [quote] } });
  render(<ConsultationDetail id={1} view="quotes" />);
  fireEvent.click(await screen.findByText("클릭 병의원"));
  if (status === "WAITING") expect(push).not.toHaveBeenCalled();
  else expect(push).toHaveBeenCalledWith(expect.stringContaining("/1/quotes/8"));
});

it("deletes a waiting quote only after confirmation", async () => {
  const quote = {
    id: 8,
    hospital_id: 9,
    hospital_name: "배정 병의원",
    status: "WAITING",
    selection_type: "SELECTED",
    matched_categories: [],
    quoted_categories: [],
    recommended_events: [],
    total_amount: null,
    answered_at: null,
  };
  get.mockResolvedValue({ success: true, data: { ...detail, quotes: [quote], assigned_count: 1 } });
  remove.mockResolvedValue({ success: true, data: detail });
  render(<ConsultationDetail id={1} view="quotes" />);
  fireEvent.click(await screen.findByRole("button", { name: "배정 병의원 견적 삭제" }));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith("/remote-consultations/1/quotes/8"));
  await waitFor(() => expect(screen.queryByText("배정 병의원")).toBeNull());
});

it("searches eligible hospitals and assigns the selected hospital", async () => {
  get.mockImplementation((path: string) =>
    Promise.resolve(
      path.endsWith("/hospitals")
        ? {
            success: true,
            data: [
              { id: 9, name: "검색 병의원", business_number: "1234567890", categories: [{ id: 1, name: "피부과" }] },
              { id: 10, name: "추가 병의원", categories: [] },
            ],
            meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
          }
        : { success: true, data: detail },
    ),
  );
  post.mockResolvedValue({ success: true, data: { ...detail, assigned_count: 1 } });
  render(<ConsultationDetail id={1} view="quotes" />);
  fireEvent.click(await screen.findByRole("button", { name: "직접 배정" }));
  const checkbox = await screen.findByRole("checkbox", { name: "검색 병의원 선택" });
  expect(screen.getByText("123-45-67890")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "병의원 검색" }), { target: { value: "123-45-67890" } });
  fireEvent.click(screen.getByRole("button", { name: "검색" }));
  await waitFor(() =>
    expect(
      get.mock.calls.some(
        ([path, filters]) => path === "/remote-consultations/1/hospitals" && filters?.q === "123-45-67890",
      ),
    ).toBe(true),
  );
  await waitFor(() =>
    expect((screen.getByRole("checkbox", { name: "검색 병의원 선택" }) as HTMLInputElement).disabled).toBe(false),
  );
  fireEvent.click(checkbox);
  expect((checkbox as HTMLInputElement).checked).toBe(true);
  expect(checkbox.closest("tr")?.classList.contains("bg-brand-50")).toBe(false);
  expect(checkbox.closest("td")).toBe(checkbox.closest("tr")?.firstElementChild);
  fireEvent.click(screen.getByRole("checkbox", { name: "추가 병의원 선택" }));
  expect((checkbox as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "배정" }));
  await waitFor(() => expect(post).toHaveBeenCalledWith("/remote-consultations/1/quotes", { hospital_ids: [9, 10] }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it.each([
  ["REVIEWING", "검수"],
  ["REJECTED", "반려"],
])("changes approval status to %s without assigning hospitals", async (status, label) => {
  get.mockResolvedValue({ success: true, data: detail });
  patch.mockResolvedValue({ success: true, data: { ...detail, approval_status: status } });
  render(<ConsultationDetail id={1} />);
  fireEvent.click(await screen.findByRole("button", { name: label }));
  fireEvent.click(screen.getByRole("button", { name: "확인" }));
  await waitFor(() => expect(patch).toHaveBeenCalledWith("/remote-consultations/1/status", { status }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByText(label)).toBeTruthy();
  expect(post).not.toHaveBeenCalled();
  if (status === "REJECTED")
    expect((screen.getByRole("button", { name: "신청 승인" }) as HTMLButtonElement).disabled).toBe(true);
});

it("uses the common detail spinner while fetching", () => {
  get.mockReturnValue(new Promise(() => {}));
  render(<ConsultationDetail id={1} />);
  expect(screen.getByRole("status").textContent).toContain("상담 상세 정보를 불러오는 중");
});

it.each(["application", "quotes", "quote"] as const)(
  "keeps %s detail navigation and headings consistent",
  async (view) => {
    const quote = {
      id: 8,
      hospital_name: "테스트 병의원",
      status: "ANSWERED",
      selection_type: "SELECTED",
      quoted_categories: [{ id: 1, name: "피부과" }],
      matched_categories: [],
      recommended_events: [],
      total_amount: 500000,
      answered_at: "2026-09-30T00:00:00Z",
    };
    get.mockImplementation((path: string) =>
      Promise.resolve({
        success: true,
        data: path.endsWith("/quotes/8") ? quote : { ...detail, quotes: [quote], assigned_count: 1 },
      }),
    );
    render(<ConsultationDetail id={1} view={view} quoteId={view === "quote" ? 8 : undefined} />);
    const title = await screen.findByRole("heading", { name: "회원정보" });
    expect(title.classList.contains("font-semibold")).toBe(true);
    expect(screen.queryByRole("link", { name: "목록으로" })).toBeNull();
    expect(screen.queryByText("신청 #1")).toBeNull();
    if (view === "application") {
      expect(title.parentElement?.contains(screen.getByRole("button", { name: "신청 승인" }))).toBe(true);
      for (const label of ["정면", "측면", "45도", "기타"]) {
        expect(screen.getByText(label).classList.contains("aspect-[76/44]")).toBe(true);
      }
      for (const label of ["스타일 1", "스타일 2", "스타일 3", "스타일 4"]) {
        expect(screen.getByText(label)).toBeTruthy();
      }
      expect(screen.queryByRole("heading", { name: "병의원 배정 · 승인" })).toBeNull();
      const notes = screen.getByRole("heading", { name: "회원 특이사항" }).closest("section");
      const inquiry = screen.getByRole("heading", { name: "문의사항" }).closest("section");
      expect(notes?.parentElement).toBe(inquiry?.parentElement);
      expect(notes?.parentElement?.classList.contains("md:grid-cols-2")).toBe(true);
    }
    if (view !== "application") {
      if (view === "quotes")
        expect(screen.getByText("피부과").parentElement?.classList.contains("bg-brand-50")).toBe(true);
      expect(screen.getByText("500,000원").classList.contains("text-3xl")).toBe(false);
      if (view === "quote") {
        expect(screen.queryByText("견적 대상 부위")).toBeNull();
        expect(screen.getByText("500,000원").classList.contains("text-right")).toBe(true);
      }
    }
    if (view === "quotes") {
      expect(screen.getByText("견적 상세")).toBeTruthy();
      expect((screen.getByRole("button", { name: "직접 배정" }) as HTMLButtonElement).disabled).toBe(false);
      expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
        "ID",
        "신청일",
        "상담완료일",
        "병의원선택",
        "병의원",
        "수술부위",
        "상담여부",
        "총예상금액",
        "추천이벤트",
        "삭제",
      ]);
      expect(screen.getByText("상담")).toBeTruthy();
      expect(screen.queryByText("신청", { exact: true })).toBeNull();
      expect(screen.queryByText(/병의원마다 견적 대상 부위/)).toBeNull();
      expect(screen.queryByText(/관리자 승인 후 병의원이 배정/)).toBeNull();
    }
  },
);

it.each(["APPROVED", "PENDING"])("checks %s after an approval timeout without resending", async (status) => {
  get.mockResolvedValueOnce({ success: true, data: detail });
  get.mockResolvedValueOnce({
    success: true,
    data: { ...detail, approval_status: status, assigned_count: status === "APPROVED" ? 3 : 0 },
  });
  post.mockRejectedValueOnce(new ApiRequestTimeoutError(true));
  render(<ConsultationDetail id={1} />);
  fireEvent.click(await screen.findByRole("button", { name: "신청 승인" }));
  fireEvent.click(screen.getByRole("button", { name: "승인" }));
  await waitFor(() =>
    expect(showAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: status === "APPROVED" ? "승인 완료" : "승인 결과 확인 필요",
      }),
    ),
  );
  expect(post).toHaveBeenCalledOnce();
  expect(get).toHaveBeenCalledTimes(2);
});
