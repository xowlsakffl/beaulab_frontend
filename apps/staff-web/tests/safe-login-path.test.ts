import { describe, expect, it } from "vitest";
import { safeLoginPath } from "@/lib/common/navigation/safe-login-path";

describe("login return path", () => {
  it.each([
    undefined,
    ["/users"],
    "https://evil.invalid",
    "//evil.invalid",
    "javascript:void(0)",
    "/\\evil.invalid",
    "/a/..//evil.invalid",
    "/%2e%2e//evil.invalid",
    "/\n/evil.invalid",
    "/login?next=/login",
  ])("rejects unsafe return target %s", (value) => {
    expect(safeLoginPath(value)).toBe("/hospital-dashboard/dashboard");
  });
  it("preserves an internal path, query and fragment", () => {
    expect(safeLoginPath("/hospital-manage/hospitals?page=2&q=hello%20world#list")).toBe(
      "/hospital-manage/hospitals?page=2&q=hello%20world#list",
    );
  });
});
