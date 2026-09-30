import { afterEach, expect, it, vi } from "vitest";
import { ApiRequestCanceledError, ApiRequestTimeoutError, createClient } from "@beaulab/api-client/web";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function stalledClient() {
  const fetchMock = vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith("/auth/csrf")) {
      return new Response(JSON.stringify({ success: true, data: { csrf_token: "test-csrf" } }));
    }
    return new Promise<Response>((_resolve, reject) => {
      options.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), {
        once: true,
      });
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return { client: createClient({ actor: "staff", baseURL: "https://example.test/api/v1/staff" }), fetchMock };
}

it("bounds writes without retrying a possibly committed request", async () => {
  vi.useFakeTimers();
  const { client, fetchMock } = stalledClient();
  const result = client.post("/remote-consultations/1/approve", {}).catch((error) => error);
  await vi.advanceTimersByTimeAsync(60_000);
  const error = await result;
  expect(error).toBeInstanceOf(ApiRequestTimeoutError);
  expect(error.mayHaveCommitted).toBe(true);
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith("/approve"))).toHaveLength(1);
});

it("keeps the 30 second read timeout", async () => {
  vi.useFakeTimers();
  const { client } = stalledClient();
  const result = client.get("/items").catch((error) => error);
  await vi.advanceTimersByTimeAsync(30_000);
  const error = await result;
  expect(error).toBeInstanceOf(ApiRequestTimeoutError);
  expect(error.mayHaveCommitted).toBe(false);
});

it("allows longer uploads and honors an explicit timeout", async () => {
  vi.useFakeTimers();
  const { client } = stalledClient();
  let settled = false;
  const result = client.post("/upload", new FormData()).catch((error) => {
    settled = true;
    return error;
  });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(await result).toBeInstanceOf(ApiRequestTimeoutError);
  const custom = client.post("/items", {}, undefined, { timeoutMs: 500 }).catch((error) => error);
  await vi.advanceTimersByTimeAsync(500);
  expect(await custom).toBeInstanceOf(ApiRequestTimeoutError);
});

it("distinguishes caller cancellation from a timeout", async () => {
  const { client } = stalledClient();
  const controller = new AbortController();
  const result = client.get("/items", undefined, { signal: controller.signal }).catch((error) => error);
  controller.abort();
  expect(await result).toBeInstanceOf(ApiRequestCanceledError);
});
