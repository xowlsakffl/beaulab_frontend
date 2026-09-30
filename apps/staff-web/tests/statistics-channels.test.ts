import { expect, it } from "vitest";
import { orderStatisticsChannels } from "@/lib/account-user/statistics";

it("가입 경로를 지정 순서로 표시하고 데이터가 없는 경로는 0명으로 표시한다", () => {
  const items = orderStatisticsChannels([
    { channel: "EMAIL", label: "이메일", count: 8, percentage: 80 },
    { channel: "KAKAO", label: "카카오톡", count: 2, percentage: 20 },
  ]);
  expect(items.map(({ channel }) => channel)).toEqual(["KAKAO", "NAVER", "GOOGLE", "INSTAGRAM", "EMAIL", "EMAIL_NO_CONTACT"]);
  expect(items[0]).toEqual({ channel: "KAKAO", label: "카카오", count: 2, percentage: 20 });
  expect(items[2].count).toBe(0);
  expect(items[4].count).toBe(8);
});

it("기존 가입 경로를 숨기거나 다른 경로로 합치지 않는다", () => {
  const items = orderStatisticsChannels([{ channel: "UNKNOWN", label: "미확인", count: 3, percentage: 100 }]);
  expect(items.at(-1)?.channel).toBe("UNKNOWN");
  expect(items.reduce((sum, item) => sum + item.count, 0)).toBe(3);
});
