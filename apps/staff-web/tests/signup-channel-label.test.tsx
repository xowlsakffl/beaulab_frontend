import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { SignupChannelLabel } from "@/components/account-user/SignupChannelLabel";

afterEach(cleanup);

it("현황용 한 줄 표시는 이메일 오른쪽에 작은 회색 보조 문구를 표시한다", () => {
  render(<SignupChannelLabel channel="EMAIL_NO_CONTACT" label="이메일" inline />);
  const label = screen.getByText("이메일");
  expect(label.parentElement?.classList.contains("flex-col")).toBe(false);
  expect(label.parentElement?.classList.contains("whitespace-nowrap")).toBe(true);
  expect(screen.getByText("연락처 미등록").classList.contains("text-gray-400")).toBe(true);
});

it("연락처 미등록 이메일은 가입 경로와 보조 문구를 두 줄로 표시한다", () => {
  render(<SignupChannelLabel channel="EMAIL_NO_CONTACT" label="이메일(연락처 x)" />);
  const label = screen.getByText("이메일");
  const note = screen.getByText("연락처 미등록");
  expect(label.parentElement?.classList.contains("flex-col")).toBe(true);
  expect(note.classList.contains("text-[11px]")).toBe(true);
  expect(note.classList.contains("text-gray-400")).toBe(true);
  expect(screen.queryByText("이메일(연락처 x)")).toBeNull();
});

it("일반 이메일에는 연락처 미등록 문구를 표시하지 않는다", () => {
  render(<SignupChannelLabel channel="EMAIL" label="이메일" />);
  expect(screen.getByText("이메일")).toBeTruthy();
  expect(screen.queryByText("연락처 미등록")).toBeNull();
});

it("다른 가입 경로와 값이 없는 경우의 표시는 유지한다", () => {
  const view = render(<SignupChannelLabel channel="KAKAO" label="카카오" />);
  expect(screen.getByText("카카오")).toBeTruthy();
  view.rerender(<SignupChannelLabel />);
  expect(screen.getByText("-")).toBeTruthy();
});
