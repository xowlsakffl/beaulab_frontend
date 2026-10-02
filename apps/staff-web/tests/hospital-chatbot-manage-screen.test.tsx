import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/(admin)/(pages)/(common)/hospital-chatbot/consultations/HospitalChatbotConsultationsPageClient";

const state = vi.hoisted(() => ({ query: {} as Record<string, unknown>, refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/hospital-chatbot/consultations",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/common/realtime", () => ({ realtime: () => null }));
vi.mock("@/lib/common/api", () => ({ api: {}, downloadFile: vi.fn() }));
vi.mock("@/hooks/common/useSyncCurrentPageQuery", () => ({ useSyncCurrentPageQuery: () => {} }));
vi.mock("@/hooks/hospital-chatbot/useHospitalChatbotFeed", () => ({
  useHospitalChatbotFeed: (query: Record<string, unknown>) => {
    state.query = query;
    return {
      rows: [],
      meta: { status_counts: { all: 9, waiting: 2, connected: 3, ended: 3, canceled: 1 } },
      loading: false,
      refreshing: false,
      error: null,
      refresh: state.refresh,
      onScroll: vi.fn(),
      loadMore: vi.fn(),
      changed: false,
    };
  },
}));
vi.mock("@/components/hospital-chatbot/consultations/HospitalChatbotConsultationList", () => ({
  HospitalChatbotConsultationList: () => <div>목록 영역</div>,
}));
vi.mock("@/components/hospital-chatbot/consultations/HospitalChatbotConversationPanel", () => ({
  HospitalChatbotConversationPanel: () => null,
}));
vi.mock("@beaulab/ui-admin", () => ({
  useGlobalAlert: () => ({ showAlert: vi.fn() }),
  InputField: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
  Button: ({
    variant: _variant,
    size: _size,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant: string; size: string }) => <button {...props} />,
  FormCheckbox: ({
    label,
    checked,
    onChange,
  }: {
    label: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) => (
    <label>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  ),
  CategoryBadgeList: ({ values }: { values: string[] }) => <span>{values.join(" ")}</span>,
  Search: () => <svg data-testid="search-icon" />,
  MessagesSquare: () => <svg />,
  SlidersHorizontal: () => <span />,
  RefreshCw: () => <span />,
  DateRangeFilterDropdown: () => <button>기간 선택</button>,
  Select: ({
    options,
    onChange,
    showPlaceholderOption: _show,
    ...props
  }: {
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    showPlaceholderOption: boolean;
    id: string;
    value: string;
    disabled?: boolean;
  }) => (
    <select {...props} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("상담 목록 화면", () => {
  it("전체가 기본이고 새로고침이 조건 오른쪽에 있다", () => {
    render(<Page />);
    expect(screen.getByRole("button", { name: "전체 9" }).getAttribute("aria-pressed")).toBe("true");
    expect(state.query.status).toBe("WAITING,CONNECTED,ENDED,CANCELED");
    const filter = screen.getByRole("button", { name: "조건" });
    expect(filter.nextElementSibling).toBe(screen.getByRole("button", { name: "새로고침" }));
    expect(screen.queryByText(/먼저 누른 상담원/)).toBeNull();
    expect(screen.getByTestId("search-icon")).toBeTruthy();
    expect(filter.className).not.toContain("text-brand");
  });
  it("한 글자로 자동 검색하고 상태를 바꿔도 검색을 유지한다", async () => {
    render(<Page />);
    fireEvent.change(screen.getByRole("textbox", { name: "병의원 ID, 병의원명 검색" }), { target: { value: "뷰" } });
    expect(state.query.q).toBeUndefined();
    await waitFor(() => expect(state.query.q).toBe("뷰"));
    fireEvent.click(screen.getByRole("button", { name: "종료 3" }));
    expect(state.query.q).toBe("뷰");
    expect(state.query.status).toBe("ENDED");
  });
  it("조건은 오버레이로 열리고 적용하면 닫힌다", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "조건" }));
    expect(screen.getByRole("dialog").className).toContain("absolute");
    expect(screen.queryByLabelText("종료 사유")).toBeNull();
    expect(screen.queryByLabelText("담당 범위")).toBeNull();
    expect(screen.queryByRole("button", { name: "CSV 내보내기" })).toBeNull();
    expect(screen.queryByLabelText("상담원 ID")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "적용" }));
    expect(state.query.mine).toBeUndefined();
    fireEvent.click(screen.getByRole("checkbox", { name: "내 담당" }));
    expect(state.query.mine).toBe("1");
    expect(
      screen
        .getByRole("group", { name: "상담 목록 및 담당 필터" })
        .contains(screen.getByRole("checkbox", { name: "내 담당" })),
    ).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
