import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AccountUserStatistics from "@/components/account-user/statistics/AccountUserStatistics";
import { HospitalWalletDashboardSummary } from "@/components/hospital-wallet/dashboard/HospitalWalletDashboardSummary";
import { HospitalWalletMonthlyChart } from "@/components/hospital-wallet/dashboard/HospitalWalletMonthlyChart";
import { HospitalWalletCategoryCharts } from "@/components/hospital-wallet/dashboard/HospitalWalletCategoryCharts";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/common/api", () => ({ api: { get } }));
vi.mock("@beaulab/ui-admin", () => ({
  Card: ({ as: Component = "div", ...props }: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }) => <Component {...props} />,
  ArrowDownRight: () => null,
  ArrowUpRight: () => null,
  SpinnerBlock: ({ label }: { label: string }) => <span role="status">{label}</span>,
  LineChartOne: () => <div data-testid="line-chart" />,
  DoubleBarChart: () => <div data-testid="bar-chart" />,
  PieChartFour: () => <div data-testid="pie-chart" />,
}));

beforeEach(() => { get.mockReset(); });
afterEach(cleanup);

it("충전금은 데이터 로딩 중에도 요약과 차트 제목을 유지하고 빈 차트는 그리지 않는다", () => {
  render(<><HospitalWalletDashboardSummary overview={null} loading /><HospitalWalletMonthlyChart items={[]} loading /><HospitalWalletCategoryCharts surgery={[]} treatment={[]} loading /></>);
  expect(within(screen.getByRole("region", { name: "충전금 현황 요약" })).getAllByText("-")).toHaveLength(4);
  expect(screen.getByRole("heading", { name: "월별 충전금 추이" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "성형DB 부위별 비율" })).toBeTruthy();
  expect(screen.getAllByRole("status")).toHaveLength(3);
  expect(screen.queryByTestId("bar-chart")).toBeNull();
  expect(screen.queryByTestId("pie-chart")).toBeNull();
});

it("회원 현황은 충전금과 동일한 요약 영역과 제목 스타일을 사용한다", () => {
  get.mockImplementation(() => new Promise(() => {}));
  render(<><AccountUserStatistics /><HospitalWalletDashboardSummary overview={null} loading /><HospitalWalletMonthlyChart items={[]} loading /></>);
  expect(screen.getByRole("region", { name: "회원 현황 요약" }).className).toBe(screen.getByRole("region", { name: "충전금 현황 요약" }).className);
  expect(screen.getByRole("heading", { name: "방문자 추이" }).className).toBe(screen.getByRole("heading", { name: "월별 충전금 추이" }).className);
  expect(get).toHaveBeenCalledTimes(3);
});

it("차트 탭을 바꿔도 요약과 가입 경로를 다시 조회하지 않는다", async () => {
  get.mockImplementation(async (path: string) => ({ success: true, data: path.endsWith("summary") ? {
    as_of: "2026-09-30T12:00:00+09:00", has_members: true, has_visits: true,
    today_visits: { value: 3, change_percent: 50 }, month_visits: { value: 30, change_percent: 10 },
    total_members: { value: 100, increase: 1 }, today_signups: { value: 1, change_percent: 0 },
  } : path.endsWith("channels") ? { total: 100, items: [{ channel: "EMAIL_NO_CONTACT", label: "이메일", count: 100, percentage: 100 }] } : { has_data: true, points: [{ date: "2026-09-30", label: "09/30", count: 3 }] } }));
  render(<AccountUserStatistics />);
  await screen.findByTestId("line-chart");
  fireEvent.click(screen.getByRole("tab", { name: "월별" }));
  await waitFor(() => expect(get).toHaveBeenCalledTimes(4));
  expect(get.mock.calls.filter(([path]) => path.endsWith("summary"))).toHaveLength(1);
  expect(get.mock.calls.filter(([path]) => path.endsWith("channels"))).toHaveLength(1);
  expect(get.mock.calls[3][0]).toBe("/users/statistics/visits?period=monthly");
  expect(screen.getByText("연락처 미등록")).toBeTruthy();
});
