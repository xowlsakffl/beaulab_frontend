"use client";

import React from "react";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";

import { api, isApiRequestCanceledError } from "@/lib/common/api";
import {
  chatbotDashboardQuery,
  normalizeChatbotDashboardOverview,
  type ChatbotDashboardOverview,
  type ChatbotDashboardOverviewApiData,
} from "@/lib/hospital-chatbot/dashboard";

/** 「지금 대기 중」만 이 주기로 다시 읽는다. 나머지는 기간을 바꾸거나 새로고침을 눌러야 바뀐다. */
const LIVE_POLL_MS = 30_000;

type LiveApiItem = { waiting_seconds?: number | null };

export function useHospitalChatbotDashboard(range: DateRange | undefined) {
  const [overview, setOverview] = React.useState<ChatbotDashboardOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [liveStale, setLiveStale] = React.useState(false);
  const [version, setVersion] = React.useState(0);

  const query = React.useMemo(() => chatbotDashboardQuery(range), [range]);

  React.useEffect(() => {
    let active = true;

    const fetchOverview = async () => {
      // 오류는 성공할 때 지운다. 다시 시도하는 동안 옛 화면이 잠깐 돌아오지 않게.
      setRefreshing(true);

      try {
        const response = await api.get<ChatbotDashboardOverviewApiData>("/hospital-chatbot/dashboard", query, {
          latestKey: "hospital-chatbot:dashboard",
        });

        if (!isApiSuccess(response)) {
          throw new Error(response.error.message || "대시보드를 불러오지 못했습니다.");
        }

        if (active) {
          setOverview(normalizeChatbotDashboardOverview(response.data));
          setError(null);
          setLiveStale(false);
        }
      } catch (requestError) {
        if (!active || isApiRequestCanceledError(requestError)) return;
        setError(requestError instanceof Error ? requestError.message : "대시보드 조회 중 오류가 발생했습니다.");
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void fetchOverview();

    return () => {
      active = false;
    };
  }, [query, version]);

  /*
   * 지금 대기 중은 기간과 무관한 현재 값이라 대시보드 전체를 다시 세지 않고 대기 목록 한 줄만 읽는다.
   * 실패하면 마지막 값을 두고 "갱신 실패"만 표시한다. 다음 주기에 다시 간다.
   */
  const hasOverview = overview !== null;
  React.useEffect(() => {
    // 오류 화면이 떠 있는 동안은 돌지 않는다. 보이지 않는 값을 갱신할 이유가 없다.
    if (!hasOverview || error) return;

    const timer = window.setInterval(async () => {
      if (document.hidden) return;

      try {
        const response = await api.get<LiveApiItem[]>(
          "/hospital-chatbot/consultations",
          { status: "WAITING", sort: "queue", per_page: 1 },
          { latestKey: "hospital-chatbot:dashboard:live" },
        );

        if (!isApiSuccess(response)) throw new Error(response.error.message);

        const meta = response.meta as { total?: number } | null;
        const longest = response.data[0]?.waiting_seconds;

        setOverview((current) =>
          current === null
            ? current
            : {
                ...current,
                live: {
                  waiting: Number(meta?.total ?? response.data.length),
                  longestWaitingSeconds: typeof longest === "number" ? longest : null,
                  checkedAt: new Date().toISOString(),
                },
              },
        );
        setLiveStale(false);
      } catch (pollError) {
        if (isApiRequestCanceledError(pollError)) return;
        setLiveStale(true);
      }
    }, LIVE_POLL_MS);

    return () => window.clearInterval(timer);
  }, [hasOverview, error]);

  const refresh = React.useCallback(() => setVersion((current) => current + 1), []);

  return { overview, loading, refreshing, error, liveStale, refresh };
}
