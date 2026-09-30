import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ConsultationFilters } from "@/components/remote-consultation/ConsultationFilters";
import { parseFilters } from "@/lib/remote-consultation/types";

afterEach(cleanup);

it("clears unsaved fields and validation errors even when the URL does not change", () => {
  const onApply = vi.fn();
  const onReset = vi.fn();
  render(<ConsultationFilters initial={parseFilters(new URLSearchParams())} onApply={onApply} onReset={onReset} />);
  fireEvent.change(screen.getByLabelText("검색"), { target: { value: "테스트" } });
  fireEvent.change(screen.getByLabelText("출생연도 시작"), { target: { value: "2000" } });
  fireEvent.change(screen.getByLabelText("출생연도 종료"), { target: { value: "1990" } });
  fireEvent.click(screen.getByRole("button", { name: "검색" }));
  expect(screen.getByRole("alert").textContent).toContain("출생연도");
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "검색 초기화" }));
  expect((screen.getByLabelText("검색") as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText("출생연도 시작") as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText("출생연도 종료") as HTMLInputElement).value).toBe("");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(onReset).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "검색" }));
  expect(onApply).toHaveBeenCalledWith(parseFilters(new URLSearchParams()));
});

it("keeps draft changes separate until the search is submitted", () => {
  const onApply = vi.fn();
  render(
    <ConsultationFilters
      initial={parseFilters(new URLSearchParams("gender=FEMALE&q=old"))}
      onApply={onApply}
      onReset={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText("검색"), { target: { value: "new" } });
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "검색" }));
  expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ gender: "FEMALE", q: "new" }));
});
