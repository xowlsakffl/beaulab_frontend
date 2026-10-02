"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { api } from "@/lib/common/api";
import {
  MESSAGE_SETTINGS_ENDPOINT,
  type HospitalChatbotMessageSettings,
  type HospitalChatbotMacro,
} from "@/lib/hospital-chatbot/message-settings";

export function useHospitalChatbotMacros() {
  const [macros, setMacros] = React.useState<HospitalChatbotMacro[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [revision, reload] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void api
      .get<HospitalChatbotMessageSettings>(MESSAGE_SETTINGS_ENDPOINT)
      .then((response) => {
        if (!active) return;
        if (isApiSuccess(response)) setMacros(response.data.macros ?? []);
        else {
          setMacros([]);
          setError("매크로를 불러오지 못했습니다.");
        }
      })
      .catch(() => {
        if (active) {
          setMacros([]);
          setError("매크로를 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  React.useEffect(() => {
    window.addEventListener("focus", reload);
    window.addEventListener("hospital-chatbot:message-settings-changed", reload);
    return () => {
      window.removeEventListener("focus", reload);
      window.removeEventListener("hospital-chatbot:message-settings-changed", reload);
    };
  }, []);
  return { macros, loading, error, reload };
}
