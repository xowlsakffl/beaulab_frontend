"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  createHospitalChatbot,
  type HospitalChatbotAvailability,
  type HospitalChatbotConsultation,
  type HospitalChatbotQna,
} from "@beaulab/hospital-chatbot-sdk";

import { hospitalApi } from "@/lib/common/api";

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
      requestConsultation: async ({ signal }) => {
        const response = await hospitalApi.post<ConsultationEnvelope>(
          "/hospital-chatbot/consultations",
          { source_page_path: window.location.pathname },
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
