import type { HospitalChatbotEvent } from "@beaulab/hospital-chatbot-sdk";

/**
 * SDK 이벤트 중 대시보드가 세는 둘만 서버로 보낸다(대시보드 PRD §10 EVT-01·02).
 *
 * 상담 요청은 보내지 않는다. 상담 테이블의 행이 그 사실이다. 보내기 실패는 버린다.
 * 수집이 죽어도 챗봇은 평소처럼 동작해야 하고, 사용자는 그걸 알 필요가 없다.
 */
export type HospitalChatbotUsageEvent = {
  event_type: "WIDGET_OPENED" | "QNA_VIEWED";
  qna_id?: number;
  source_page_path: string;
};

/** 같은 질문을 이 안에 다시 누르면 더블클릭으로 본다. */
export const USAGE_EVENT_DEDUPE_MS = 2000;

export function toUsageEvent(event: HospitalChatbotEvent, pagePath: string): HospitalChatbotUsageEvent | null {
  if (event.type === "opened") {
    return { event_type: "WIDGET_OPENED", source_page_path: pagePath };
  }

  if (event.type === "question-selected") {
    return { event_type: "QNA_VIEWED", qna_id: event.qnaId, source_page_path: pagePath };
  }

  return null;
}

/**
 * 이벤트를 받아 한 건씩 바로 보내는 함수를 만든다.
 *
 * 묶기·지연·재시도는 하지 않는다. 규모가 작고, 넣는 순간 오프라인 큐와 중복 제거가 따라온다.
 */
export function createUsageEventReporter(
  send: (events: HospitalChatbotUsageEvent[]) => Promise<unknown>,
  now: () => number = () => Date.now(),
): (event: HospitalChatbotEvent) => void {
  let lastViewedQnaId: number | null = null;
  let lastViewedAt = 0;

  return (event) => {
    const usage = toUsageEvent(event, typeof window === "undefined" ? "" : window.location.pathname);
    if (!usage) return;

    if (usage.event_type === "QNA_VIEWED" && usage.qna_id !== undefined) {
      const at = now();
      if (usage.qna_id === lastViewedQnaId && at - lastViewedAt < USAGE_EVENT_DEDUPE_MS) return;
      lastViewedQnaId = usage.qna_id;
      lastViewedAt = at;
    }

    // 응답을 기다리지 않는다. 실패도 알리지 않는다.
    void send([usage]).catch(() => {});
  };
}
