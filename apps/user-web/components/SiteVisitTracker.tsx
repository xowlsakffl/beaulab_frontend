"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "beaulab:visit-session";
const SESSION_IDLE_MS = 30 * 60 * 1000;
type VisitSession = { id: string; lastActive: number };
let memory: VisitSession | null = null;
const sent = new Set<string>();

function currentSession(): VisitSession {
  const now = Date.now();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && typeof saved === "object" && "id" in saved && "lastActive" in saved && typeof saved.id === "string" && typeof saved.lastActive === "number" && /^[0-9a-f-]{36}$/i.test(saved.id)) {
      memory = { id: saved.id, lastActive: saved.lastActive };
    }
  } catch { /* 저장소가 차단된 환경에서는 현재 탭 메모리만 사용한다. */ }
  if (!memory || now - memory.lastActive >= SESSION_IDLE_MS || now < memory.lastActive) {
    memory = { id: crypto.randomUUID(), lastActive: now };
  } else memory.lastActive = now;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch { /* 방문 집계 실패로 화면을 막지 않는다. */ }
  return memory;
}

export function SiteVisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let disposed = false;
    let lastTouched = 0;
    const record = async () => {
      if (disposed || document.visibilityState !== "visible" || Date.now() - lastTouched < 1000) return;
      lastTouched = Date.now();
      const touch = () => {
        if (disposed) return null;
        return currentSession().id;
      };
      try {
        const id = navigator.locks ? await navigator.locks.request(STORAGE_KEY, touch) : touch();
        if (!id || sent.has(id)) return;
        sent.add(id);
        const response = await fetch("/api/v1/user/visits", { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ session_id: id }), signal: AbortSignal.timeout(5000), keepalive: true });
        if (!response.ok) sent.delete(id);
      } catch { if (memory) sent.delete(memory.id); }
    };
    void record();
    const onActivity = () => { void record(); };
    document.addEventListener("visibilitychange", onActivity);
    document.addEventListener("pointerdown", onActivity, { passive: true });
    document.addEventListener("keydown", onActivity);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onActivity);
      document.removeEventListener("pointerdown", onActivity);
      document.removeEventListener("keydown", onActivity);
    };
  }, [pathname]);
  return null;
}
