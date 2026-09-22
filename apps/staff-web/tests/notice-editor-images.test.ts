import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNoticeEditorTempImages } from "@/hooks/notice/useNoticeEditorTempImages";
import { api } from "@/lib/common/api";

vi.mock("@/lib/common/api", () => ({ api: { post: vi.fn(), raw: vi.fn() } }));
const url = "/storage/notice/editor-images/temp/one.png";
const second = "/storage/notice/editor-images/temp/two.png";
const file = () => new File(["image"], "test.png", { type: "image/png" });
const html = `<p>공지</p><img src="${url}">`;
beforeEach(() => {
  vi.mocked(api.post)
    .mockReset()
    .mockResolvedValue({ success: true, meta: null, traceId: null, data: { url, is_temporary: true } });
  vi.mocked(api.raw).mockReset().mockResolvedValue({ success: true, meta: null, traceId: null, data: {} });
});
afterEach(cleanup);

describe("notice temporary image lifetime", () => {
  it("retains images through delete/undo and cleans only unused images after save", async () => {
    const { result, rerender } = renderHook(({ content }) => ({ ...useNoticeEditorTempImages(), content }), {
      initialProps: { content: html },
    });
    await act(async () => {
      await result.current.uploadImage(file());
    });
    vi.mocked(api.post).mockResolvedValue({
      success: true,
      meta: null,
      traceId: null,
      data: { url: second, is_temporary: true },
    });
    await act(async () => {
      await result.current.uploadImage(file());
    });
    rerender({ content: "<p>공지</p>" });
    rerender({ content: html });
    expect(api.raw).not.toHaveBeenCalled();
    act(() => {
      expect(result.current.beginSave(result.current.content)).toBe(true);
      result.current.finishSave("saved");
    });
    await waitFor(() =>
      expect(api.raw).toHaveBeenCalledWith("/notices/editor-images", { method: "DELETE", body: { urls: [second] } }),
    );
  });
  it.each(["saved", "uncertain"] as const)(
    "does not delete an image when leaving during a %s save",
    async (outcome) => {
      const { result, unmount } = renderHook(useNoticeEditorTempImages);
      await act(async () => {
        await result.current.uploadImage(file());
      });
      act(() => {
        result.current.beginSave(html);
      });
      const finish = result.current.finishSave;
      unmount();
      await act(async () => {
        finish(outcome);
      });
      expect(api.raw).not.toHaveBeenCalled();
    },
  );
  it("cleans an abandoned image after an explicitly rejected save", async () => {
    const { result, unmount } = renderHook(useNoticeEditorTempImages);
    await act(async () => {
      await result.current.uploadImage(file());
    });
    act(() => {
      result.current.beginSave(html);
    });
    const finish = result.current.finishSave;
    unmount();
    await act(async () => {
      finish("rejected");
    });
    expect(api.raw).toHaveBeenCalledWith("/notices/editor-images", { method: "DELETE", body: { urls: [url] } });
  });
  it("blocks save while uploading and cleans a late upload after leaving", async () => {
    let resolve!: (value: Awaited<ReturnType<typeof api.post>>) => void;
    vi.mocked(api.post).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }) as ReturnType<typeof api.post>,
    );
    const { result, unmount } = renderHook(useNoticeEditorTempImages);
    let upload!: Promise<unknown>;
    act(() => {
      upload = result.current.uploadImage(file()).catch((error: Error) => error);
    });
    expect(result.current.isUploading).toBe(true);
    expect(result.current.beginSave(html)).toBe(false);
    unmount();
    await act(async () => {
      resolve({ success: true, meta: null, traceId: null, data: { url, is_temporary: true } });
      await upload;
    });
    expect(api.raw).toHaveBeenCalled();
  });
  it("never deletes permanent images from the edit upload contract", async () => {
    vi.mocked(api.post).mockResolvedValue({
      success: true,
      meta: null,
      traceId: null,
      data: { url: "/storage/notice/1/editor-images/one.png", is_temporary: false },
    });
    const { result, unmount } = renderHook(useNoticeEditorTempImages);
    await act(async () => {
      await result.current.uploadImage(file(), 1);
    });
    unmount();
    expect(api.raw).not.toHaveBeenCalled();
  });
});
