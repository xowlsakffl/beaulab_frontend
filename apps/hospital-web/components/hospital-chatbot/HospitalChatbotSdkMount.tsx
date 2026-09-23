"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  createHospitalChatbot,
  type HospitalChatbotAvailability,
  type HospitalChatbotQna,
} from "@beaulab/hospital-chatbot-sdk";

import { hospitalApi } from "@/lib/common/api";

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
    });

    chatbot.mount();

    return () => {
      chatbot.destroy();
    };
  }, []);

  return null;
}
