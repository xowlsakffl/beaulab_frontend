import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEventAdEventOptions } from "@/hooks/hospital-event-ad/useEventAdEventOptions";
import { api } from "@/lib/common/api";
import { invalidateListDataCache } from "@/lib/common/list-data-cache";

vi.mock("@/lib/common/api", () => ({ api: { get: vi.fn() }, isApiRequestCanceledError: () => false }));
function response(id: number, page = 1) {
  return {
    success: true as const,
    traceId: null,
    data: [{ id, name: `Event ${id}`, allow_status: "APPROVED", admin_status: "NORMAL" }],
    meta: { current_page: page, last_page: 7, per_page: 10, total: 61 },
  };
}
beforeEach(() => {
  vi.mocked(api.get).mockReset();
  invalidateListDataCache();
});
afterEach(cleanup);

describe("event choices", () => {
  it("ignores a previous hospital's late response", async () => {
    const pending: Array<(value: Awaited<ReturnType<typeof api.get>>) => void> = [];
    vi.mocked(api.get).mockImplementation(
      () => new Promise((resolve) => pending.push(resolve)) as ReturnType<typeof api.get>,
    );
    const { result, rerender } = renderHook(({ hospitalId }) => useEventAdEventOptions(hospitalId), {
      initialProps: { hospitalId: 1 },
    });
    await waitFor(() => expect(pending).toHaveLength(1));
    rerender({ hospitalId: 2 });
    await waitFor(() => expect(pending).toHaveLength(2));
    await act(async () => {
      pending[1](response(202));
    });
    expect(result.current.options[0].id).toBe(202);
    await act(async () => {
      pending[0](response(101));
    });
    expect(result.current.options[0].id).toBe(202);
  });
  it("loads beyond the former fifty-row cap and resets pagination for a new hospital", async () => {
    vi.mocked(api.get).mockResolvedValue(response(1));
    const { result, rerender } = renderHook(({ hospitalId }) => useEventAdEventOptions(hospitalId), {
      initialProps: { hospitalId: 1 },
    });
    await waitFor(() => expect(result.current.options).toHaveLength(1));
    vi.mocked(api.get).mockResolvedValue(response(61, 7));
    act(() => result.current.setPage(7));
    await waitFor(() => expect(result.current.options[0]?.id).toBe(61));
    expect(api.get).toHaveBeenLastCalledWith(
      "/hospital-events",
      expect.objectContaining({ page: 7, per_page: 10, hospital_id: 1 }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    rerender({ hospitalId: 2 });
    expect(result.current.page).toBe(1);
    expect(result.current.options).toEqual([]);
  });
  it("clears choices when the hospital is cleared", async () => {
    vi.mocked(api.get).mockResolvedValue(response(1));
    const { result, rerender } = renderHook(
      ({ hospitalId }: { hospitalId: number | null }) => useEventAdEventOptions(hospitalId),
      { initialProps: { hospitalId: 1 as number | null } },
    );
    await waitFor(() => expect(result.current.options).toHaveLength(1));
    rerender({ hospitalId: null });
    expect(result.current.options).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });
});
