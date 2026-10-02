"use client";

import React from "react";
import { useHospitalSession } from "@/hooks/common/useHospitalSession";
import { realtime } from "@/lib/common/realtime";
import { createHospitalChatbot } from "@beaulab/hospital-chatbot-sdk";
import { createHospitalChatbotConfig } from "@/lib/hospital-chatbot/adapter";
import { trackHospitalPresence } from "@/lib/hospital-chatbot/presence";

export function HospitalChatbotSdkMount() {
  const { session } = useHospitalSession();
  const hospitalId = Number(session.profile.hospital_id);
  React.useEffect(() => {
    const echo = realtime();
    const stopPresence = echo && hospitalId ? trackHospitalPresence(echo, hospitalId) : undefined;
    const chatbot = createHospitalChatbot(createHospitalChatbotConfig());
    chatbot.mount();
    return () => {
      stopPresence?.();
      chatbot.destroy();
    };
  }, [hospitalId]);
  return null;
}
