import type { StaffNotification } from "./types";

const URGENT_TYPES = new Set(["staff.hospital_chatbot.requested", "staff.hospital_chatbot.message"]);

export function isUrgentNotification(row: StaffNotification) {
  return URGENT_TYPES.has(row.type);
}

// 여러 탭이 같은 수신분을 처리해도 소리는 한 번만 재생한다. 본문은 저장하지 않는다.
export async function presentNotificationAttention(
  staffId: string,
  rows: StaffNotification[],
  present: (rows: StaffNotification[], soundAllowed: boolean) => void,
) {
  if (!rows.length || document.visibilityState !== "visible" || !document.hasFocus()) return;
  if (!navigator.locks) {
    present(rows, false);
    return;
  }
  const key = `staff:${staffId}:notification-attention`;
  try {
    await navigator.locks.request(key, () => {
      if (document.visibilityState !== "visible" || !document.hasFocus()) return;
      let records: Map<string, number>;
      try {
        const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
        const entries = Array.isArray(stored)
          ? stored.filter(
              (entry): entry is [string, number] =>
                Array.isArray(entry) &&
                entry.length === 2 &&
                typeof entry[0] === "string" &&
                typeof entry[1] === "number",
            )
          : [];
        records = new Map(entries);
      } catch {
        present(rows, false);
        return;
      }
      const fresh = rows.filter((row) => row.eventCount > (records.get(row.id) ?? 0));
      if (!fresh.length) return;
      fresh.forEach((row) => {
        records.delete(row.id);
        records.set(row.id, row.eventCount);
      });
      while (records.size > 200) records.delete(records.keys().next().value!);
      try {
        window.localStorage.setItem(key, JSON.stringify([...records]));
      } catch {
        present(fresh, false);
        return;
      }
      present(fresh, true);
    });
  } catch {
    // 잠금 실패 시 다른 탭과 중복될 수 있는 소리는 재생하지 않는다.
    if (document.visibilityState === "visible" && document.hasFocus()) present(rows, false);
  }
}
