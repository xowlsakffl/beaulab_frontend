"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  createHospitalChatbot,
  type HospitalChatbotQna,
  type HospitalChatbotInstance,
} from "@beaulab/hospital-chatbot-sdk";

import { hospitalApi } from "@/lib/common/api";

export function HospitalChatbotSdkMount() {
  const instanceRef = React.useRef<HospitalChatbotInstance | null>(null);

  React.useEffect(() => {
    const chatbot = createHospitalChatbot({
      title: "뷰랩 도움말",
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
    });

    chatbot.mount();
    instanceRef.current = chatbot;

    return () => {
      chatbot.destroy();
      instanceRef.current = null;
    };
  }, []);

  return null;
}
