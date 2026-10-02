"use client";

import React from "react";
import { getSession } from "@/lib/common/auth/session";

type IdempotencyEntry = {
  signature: string;
  key: string;
  actorId?: number;
  createdAt: number;
};

// 결과가 불명확한 금액 요청의 키를 시간 만료로 교체하면 중복 처리될 수 있다.
const queues = new Map<string, Promise<unknown>>();

async function fingerprint(value: string) {
  const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return "sha256:" + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readEntries(storageKey: string): IdempotencyEntry[] {
  const parsed: unknown = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(parsed)) throw new Error("중복 처리 방지 정보를 확인할 수 없습니다.");
  const entries = parsed.filter((entry): entry is IdempotencyEntry =>
    Boolean(
      entry &&
      typeof entry === "object" &&
      typeof entry.signature === "string" &&
      typeof entry.key === "string" &&
      typeof entry.createdAt === "number" &&
      (entry.actorId === undefined || typeof entry.actorId === "number"),
    ),
  );
  if (entries.length !== parsed.length)
    throw new Error("중복 처리 방지 정보가 손상되었습니다. 처리 내역을 확인해 주세요.");
  return entries;
}

function serialize<T>(storageKey: string, operation: () => Promise<T>): Promise<T> {
  const previous = queues.get(storageKey) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(operation);
  queues.set(storageKey, next);
  void next
    .finally(() => {
      if (queues.get(storageKey) === next) queues.delete(storageKey);
    })
    .catch(() => undefined);
  return next;
}

async function loadEntries(storageKey: string) {
  const entries = readEntries(storageKey);
  for (const entry of entries) {
    if (!/^sha256:[a-f0-9]{64}$/.test(entry.signature)) entry.signature = await fingerprint(entry.signature);
  }
  window.sessionStorage.setItem(storageKey, JSON.stringify(entries));
  return entries;
}

export function usePersistentIdempotencyKeys(namespace: string) {
  const storageKey = `beaulab:idempotency:${namespace}`;

  React.useEffect(() => {
    // 이전 버전의 원문도 요청 전환 없이 해시로 교체하고 기존 멱등 키는 보존한다.
    void serialize(storageKey, () => loadEntries(storageKey)).catch(() => undefined);
  }, [storageKey]);

  const getOrCreate = React.useCallback(
    async (signature: string) => {
      const actorId = Number(getSession()?.profile.id);
      if (!Number.isSafeInteger(actorId) || actorId <= 0) throw new Error("로그인 정보를 확인해 주세요.");
      const hash = await fingerprint(signature);
      return serialize(storageKey, async () => {
        const entries = await loadEntries(storageKey);
        if (Number(getSession()?.profile.id) !== actorId) throw new Error("로그인 정보가 변경되었습니다.");
        const existing = entries.find((entry) => entry.signature === hash && entry.actorId === actorId);
        if (existing) return existing.key;
        const legacy = entries.find((entry) => entry.signature === hash && entry.actorId === undefined);
        if (legacy) {
          // 소유자를 알 수 없는 구버전 요청에는 새 키를 발급하지 않는다.
          throw new Error(
            "이전 요청의 처리 결과를 충전금 내역에서 확인해 주세요. 중복 처리를 막기 위해 재요청을 중단했습니다.",
          );
        }
        const key = window.crypto.randomUUID();
        entries.push({ signature: hash, key, actorId, createdAt: Date.now() });
        window.sessionStorage.setItem(storageKey, JSON.stringify(entries));
        return key;
      });
    },
    [storageKey],
  );

  const confirm = React.useCallback(
    async (key: string) => {
      await serialize(storageKey, async () => {
        const entries = await loadEntries(storageKey);
        window.sessionStorage.setItem(storageKey, JSON.stringify(entries.filter((entry) => entry.key !== key)));
      });
    },
    [storageKey],
  );

  return React.useMemo(() => ({ getOrCreate, confirm }), [confirm, getOrCreate]);
}
