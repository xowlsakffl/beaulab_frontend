"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  createHospitalChatbot,
  type HospitalChatbotAvailability,
  type HospitalChatbotConsultation,
  type HospitalChatbotMessage,
  type HospitalChatbotQna,
} from "@beaulab/hospital-chatbot-sdk";

import { hospitalApi } from "@/lib/common/api";
import { realtime } from "@/lib/common/realtime";

/** 상담 API는 운영시간과 상담 상태를 함께 돌려준다. */
type ConsultationEnvelope = {
  availability: HospitalChatbotAvailability;
  consultation: HospitalChatbotConsultation | null;
};

export function HospitalChatbotSdkMount() {
  React.useEffect(() => {
    const chatbot = createHospitalChatbot({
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
        const response = await hospitalApi.get<HospitalChatbotAvailability>(
          "/hospital-chatbot/availability",
          undefined,
          { signal, latestKey: "hospital-chatbot:availability" },
        );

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
      loadMessages: async ({ consultationId, afterSequence, signal }) => {
        const response = await hospitalApi.get<HospitalChatbotMessage[]>(
          `/hospital-chatbot/consultations/${consultationId}/messages`,
          afterSequence === null ? undefined : { after_sequence: afterSequence },
          { signal, latestKey: "hospital-chatbot:messages" },
        );

        if (!isApiSuccess(response)) {
          throw new Error(response.error.message || "대화를 불러오지 못했습니다.");
        }

        const meta = response.meta as { last_sequence?: number } | null;

        return { items: response.data, lastSequence: Number(meta?.last_sequence ?? 0) };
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
      subscribeConsultation: ({ consultationId, onMessage, onConsultationChanged }) => {
        const echo = realtime();
        // Reverb가 없는 환경에서는 폴링만으로 동작한다.
        if (!echo) return () => {};

        const name = `hospital-chatbot.consultation.${consultationId}`;
        const channel = echo.private(name);

        channel.listen(".hospital-chatbot.message.created", (payload: { message?: HospitalChatbotMessage }) => {
          if (payload.message) onMessage(payload.message);
        });
        channel.listen(
          ".hospital-chatbot.consultation.changed",
          (payload: { consultation?: HospitalChatbotConsultation }) => {
            if (payload.consultation) onConsultationChanged(payload.consultation);
          },
        );

        return () => echo.leave(name);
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
    });

    chatbot.mount();

    return () => {
      chatbot.destroy();
    };
  }, []);

  return null;
}
