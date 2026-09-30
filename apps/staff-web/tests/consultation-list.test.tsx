import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ConsultationList from "@/components/remote-consultation/ConsultationList";

const { useListData, push, navigation } = vi.hoisted(() => ({
  useListData: vi.fn(),
  push: vi.fn(),
  navigation: { search: "" },
}));
vi.mock("@/hooks/common/useListData", () => ({ useListData }));
vi.mock("@/hooks/common/useSyncCurrentPageQuery", () => ({ useSyncCurrentPageQuery: () => {} }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(navigation.search),
}));
const row = {
  id: 77,
  name: "테스트 회원",
  gender: "FEMALE",
  birth_date: "1990-01-01",
  phone: "010-0000-0000",
  created_at: "2026-09-30T00:00:00Z",
  approval_status: "PENDING",
  image: null,
  categories: [
    { id: 1, name: "성형외과" },
    { id: 2, name: "피부과" },
  ],
  answer_count: 2,
};
beforeEach(() => {
  push.mockReset();
  navigation.search = "";
  useListData.mockReturnValue({ rows: [row], meta: null, loading: false, refreshing: false, error: null });
});
afterEach(cleanup);

it("기본 조회는 신청 우선 정렬을 서버에 맡기고 신청 행에 분홍색 선을 표시한다", () => {
  render(<ConsultationList />);
  expect(useListData.mock.lastCall?.[0].query.sort).toBeUndefined();
  expect(screen.getByText("77").closest("tr")?.className).toContain("shadow-[inset_3px_0_0_var(--color-brand-500)]");
});

it.each([
  ["ID", "id"],
  ["신청일", "created_at"],
  ["답변 수", "answer_count"],
  ["승인상태", "approval_status"],
])("sorts %s in both directions and resets pagination", (label, field) => {
  navigation.search = "page=3&q=회원&sort=id&direction=asc";
  render(<ConsultationList />);
  fireEvent.click(screen.getByRole("button", { name: label }));
  expect(useListData.mock.lastCall?.[0].query).toEqual(
    expect.objectContaining({ sort: field, direction: "desc", page: 1, q: "회원" }),
  );
  fireEvent.click(screen.getByRole("button", { name: label }));
  expect(useListData.mock.lastCall?.[0].query).toEqual(
    expect.objectContaining({ sort: field, direction: "asc", page: 1 }),
  );
  const link = screen.getByRole("link", { name: "테스트 회원 견적서 관리, 답변 2건" });
  const target = new URL(link.getAttribute("href")!, "http://localhost");
  expect(target.searchParams.get("returnTo")).toContain(`sort=${field}&direction=asc`);
});

it("uses plain IDs and answer counts while retaining row and quote navigation", () => {
  render(<ConsultationList />);
  expect(screen.getByText("77").closest("a")).toBeNull();
  const answer = screen.getByRole("link", { name: "테스트 회원 견적서 관리, 답변 2건" });
  expect(answer.classList.contains("underline")).toBe(true);
  expect(answer.classList.contains("text-brand-500")).toBe(false);
  expect(answer.getAttribute("href")).toContain("/77/quotes?");
  answer.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(answer);
  expect(push).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("77"));
  expect(push).toHaveBeenCalledWith(expect.stringContaining("/consultations/77?"));
  expect(screen.getByText("성형외과").parentElement?.classList.contains("bg-brand-50")).toBe(true);
  expect(screen.getByText("피부과").parentElement?.classList.contains("bg-brand-50")).toBe(true);
});

it("uses the same table spinner as the event DB rather than skeleton rows", () => {
  useListData.mockReturnValue({ rows: [], meta: null, loading: true, refreshing: false, error: null });
  const { container } = render(<ConsultationList />);
  expect(screen.getByRole("status").textContent).toContain("비대면 상담 DB 목록 불러오는 중");
  expect(container.querySelector(".animate-pulse")).toBeNull();
});
