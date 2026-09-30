import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConsultationPhoto } from "@/components/remote-consultation/ConsultationPhoto";

const { get, showAlert } = vi.hoisted(() => ({ get: vi.fn(), showAlert: vi.fn() }));
vi.mock("@/lib/common/api", () => ({ api: { get }, isApiRequestCanceledError: () => false }));
vi.mock("@beaulab/ui-admin", () => ({ Spinner: () => null, useGlobalAlert: () => ({ showAlert }) }));
vi.mock("@/components/common/MediaPreviewModal", () => ({
  MediaPreviewModal: ({ preview }: { preview: { url: string } | null }) =>
    preview ? <div role="dialog" data-url={preview.url} /> : null,
}));
const image = { id: 8, url: "https://example.test/expired", collection: "member_images" as const, slot: "FRONT" };
const fresh = { ...image, url: "https://example.test/fresh" };
beforeEach(() => {
  get.mockReset();
  showAlert.mockReset();
});
afterEach(cleanup);

it("retrieves an authorized fresh URL before opening the preview", async () => {
  get.mockResolvedValue({ success: true, data: { images: [fresh] } });
  render(<ConsultationPhoto consultationId={3} image={image} title="정면" className="" />);
  fireEvent.click(screen.getByRole("button", { name: "정면 이미지 확대" }));
  await waitFor(() => expect(screen.getByRole("dialog").getAttribute("data-url")).toBe(fresh.url));
  expect(get).toHaveBeenCalledWith(
    "/remote-consultations/3",
    undefined,
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
});

it("refreshes a failed thumbnail once without entering an error loop", async () => {
  get.mockResolvedValue({ success: true, data: { images: [fresh] } });
  render(<ConsultationPhoto consultationId={3} image={image} title="정면" className="" allowPreview={false} />);
  fireEvent.error(screen.getByRole("img"));
  await waitFor(() => expect(screen.getByRole("img").getAttribute("src")).toBe(fresh.url));
  fireEvent.error(screen.getByRole("img"));
  expect(screen.getByText("조회 실패")).toBeTruthy();
  expect(get).toHaveBeenCalledOnce();
});

it("does not open the old image when authorization fails", async () => {
  get.mockResolvedValue({ success: false, error: { message: "권한이 없습니다." } });
  render(<ConsultationPhoto consultationId={3} image={image} title="정면" className="" />);
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(showAlert).toHaveBeenCalledWith(expect.objectContaining({ message: "권한이 없습니다." })));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("cancels pending image retrieval on unmount", async () => {
  get.mockImplementation(() => new Promise(() => {}));
  const view = render(<ConsultationPhoto consultationId={3} image={image} title="정면" className="" />);
  fireEvent.click(screen.getByRole("button"));
  const signal = get.mock.calls[0][2].signal as AbortSignal;
  view.unmount();
  expect(signal.aborted).toBe(true);
});
