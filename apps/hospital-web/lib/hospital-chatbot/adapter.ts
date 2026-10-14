import { isApiSuccess } from "@beaulab/types";
import {
  type HospitalChatbotConfig,
  type HospitalChatbotAvailability,
  type HospitalChatbotConsultation,
  type HospitalChatbotMessage,
  type HospitalChatbotQna,
} from "@beaulab/hospital-chatbot-sdk";

import { hospitalApi } from "@/lib/common/api";
import { realtime } from "@/lib/common/realtime";
import { createUsageEventReporter, type HospitalChatbotUsageEvent } from "@/lib/hospital-chatbot/usage-events";

/** 상담 API는 운영시간과 상담 상태를 함께 돌려준다. */
type ConsultationEnvelope = {
  availability: HospitalChatbotAvailability;
  consultation: HospitalChatbotConsultation | null;
};

export function createHospitalChatbotConfig(): HospitalChatbotConfig {
  // 열람·질문 클릭을 대시보드용으로 서버에 남긴다. 기존 래퍼를 쓰므로 세션·CSRF는 따로 다루지 않는다.
  const reportUsage = createUsageEventReporter((events: HospitalChatbotUsageEvent[]) =>
    // 401이어도 로그인 화면으로 밀어내지 않는다. 열람 하나 기록하려는 전송이 사용자를 움직이면 안 된다.
    hospitalApi.post("/hospital-chatbot/events", events, undefined, { timeoutMs: 5000, skipUnauthorizedHandler: true }),
  );

  return {
    onEvent: reportUsage,
    loadQnas: async ({ signal }) => {
      const response = await hospitalApi.get<HospitalChatbotQna[]>("/hospital-chatbot/qnas", undefined, {
        signal,
        latestKey: "hospital-chatbot:qnas",
      });

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "Q&A를 불러오지 못했습니다.");
      }

      return response.data;
    },
    loadAvailability: async ({ signal }) => {
      const response = await hospitalApi.get<HospitalChatbotAvailability>("/hospital-chatbot/availability", undefined, {
        signal,
        latestKey: "hospital-chatbot:availability",
      });

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담 가능 시간을 확인하지 못했습니다.");
      }

      return response.data;
    },
    loadActiveConsultation: async ({ signal }) => {
      const response = await hospitalApi.get<ConsultationEnvelope>(
        "/hospital-chatbot/consultations/active",
        undefined,
        { signal, latestKey: "hospital-chatbot:consultation" },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담 상태를 확인하지 못했습니다.");
      }

      return response.data.consultation;
    },
    requestConsultation: async ({ contextQnaId, signal }) => {
      const response = await hospitalApi.post<ConsultationEnvelope>(
        "/hospital-chatbot/consultations",
        // 보던 질문을 같이 보내야 상담원 화면에도 맥락이 뜬다.
        { source_page_path: window.location.pathname, context_qna_id: contextQnaId },
        undefined,
        { signal },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담원 연결을 요청하지 못했습니다.");
      }

      const consultation = response.data.consultation;
      if (!consultation) {
        throw new Error("상담원 연결을 요청하지 못했습니다.");
      }

      return consultation;
    },
    cancelConsultation: async ({ consultationId, signal }) => {
      const response = await hospitalApi.post<ConsultationEnvelope>(
        `/hospital-chatbot/consultations/${consultationId}/cancel`,
        {},
        undefined,
        { signal },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담 요청을 취소하지 못했습니다.");
      }

      return response.data.consultation;
    },
    loadMessages: async ({ consultationId, afterSequence, beforeSequence, signal }) => {
      const response = await hospitalApi.get<HospitalChatbotMessage[]>(
        `/hospital-chatbot/consultations/${consultationId}/messages`,
        beforeSequence !== undefined
          ? { before_sequence: beforeSequence }
          : afterSequence === null
            ? undefined
            : { after_sequence: afterSequence },
        {
          signal,
          latestKey: beforeSequence !== undefined ? "hospital-chatbot:older-messages" : "hospital-chatbot:messages",
        },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "대화를 불러오지 못했습니다.");
      }

      const meta = response.meta as { last_sequence?: number; has_older?: boolean } | null;

      return {
        items: response.data,
        lastSequence: Number(meta?.last_sequence ?? 0),
        hasOlder: Boolean(meta?.has_older),
      };
    },
    sendMessage: async ({ consultationId, content, clientMessageId, signal }) => {
      const response = await hospitalApi.post<HospitalChatbotMessage>(
        `/hospital-chatbot/consultations/${consultationId}/messages`,
        { content, client_message_id: clientMessageId },
        undefined,
        { signal },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "메시지를 보내지 못했습니다.");
      }

      return response.data;
    },
    subscribeConsultation: ({
      consultationId,
      onMessage,
      onConsultationChanged,
      onConnectionChange,
      onInvalidated,
    }) => {
      const echo = realtime();
      // Reverb가 없는 환경에서는 폴링만으로 동작한다.
      if (!echo) return () => {};

      const name = `hospital-chatbot.consultation.${consultationId}`;
      const channel = echo.private(name);
      let disposed = false;
      const changed = ({ current }: { current: string }) => {
        if (!disposed && current !== "connected") onConnectionChange?.(false);
      };
      channel.subscribed(() => {
        if (!disposed) onConnectionChange?.(true);
      });
      channel.error(() => {
        if (!disposed) onConnectionChange?.(false);
      });
      echo.connector.pusher.connection.bind("state_change", changed);

      channel.listen(".hospital-chatbot.message.created", (payload: { message?: HospitalChatbotMessage }) => {
        if (payload.message) onMessage(payload.message);
        else onInvalidated?.();
      });
      channel.listen(
        ".hospital-chatbot.consultation.changed",
        (payload: { consultation?: HospitalChatbotConsultation }) => {
          if (payload.consultation) onConsultationChanged(payload.consultation);
          else onInvalidated?.();
        },
      );

      return () => {
        disposed = true;
        echo.connector.pusher.connection.unbind("state_change", changed);
        echo.leave(name);
      };
    },
    endConsultation: async ({ consultationId, signal }) => {
      const response = await hospitalApi.post<ConsultationEnvelope>(
        `/hospital-chatbot/consultations/${consultationId}/end`,
        {},
        undefined,
        { signal },
      );

      if (!isApiSuccess(response)) {
        throw new Error(response.error.message || "상담을 종료하지 못했습니다.");
      }

      return response.data.consultation;
    },
  };
}
