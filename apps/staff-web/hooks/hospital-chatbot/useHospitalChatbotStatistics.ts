"use client";

import React from "react";
import type { DateRange } from "react-day-picker";
import { isApiSuccess } from "@beaulab/types";

import { api, isApiRequestCanceledError } from "@/lib/common/api";
import {
  chatbotStatisticsQuery,
  normalizeChatbotStatisticsLive,
  normalizeChatbotStatisticsOverview,
  type ChatbotStatisticsOverview,
  type ChatbotStatisticsOverviewApiData,
} from "@/lib/hospital-chatbot/statistics";

/** 「지금 대기 중」만 이 주기로 다시 읽는다. 나머지는 기간을 바꾸거나 새로고침을 눌러야 바뀐다. */
const LIVE_POLL_MS = 30_000;

export function useHospitalChatbotStatistics(range: DateRange | undefined) {
  const [overview, setOverview] = React.useState<ChatbotStatisticsOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [liveStale, setLiveStale] = React.useState(false);
  const [version, setVersion] = React.useState(0);

  const query = React.useMemo(() => chatbotStatisticsQuery(range), [range]);

  React.useEffect(() => {
    let active = true;

    const fetchOverview = async () => {
      // 오류는 성공할 때 지운다. 다시 시도하는 동안 옛 화면이 잠깐 돌아오지 않게.
      setRefreshing(true);

      try {
        const response = await api.get<ChatbotStatisticsOverviewApiData>("/hospital-chatbot/statistics", query, {
          latestKey: "hospital-chatbot:statistics",
        });

        if (!isApiSuccess(response)) {
          throw new Error(response.error.message || "통계를 불러오지 못했습니다.");
        }

        if (active) {
          setOverview(normalizeChatbotStatisticsOverview(response.data));
          setError(null);
          setLiveStale(false);
        }
      } catch (requestError) {
        if (!active || isApiRequestCanceledError(requestError)) return;
        setError(requestError instanceof Error ? requestError.message : "통계 조회 중 오류가 발생했습니다.");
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
   * 지금 대기 중은 전용 집계로 읽는다. 상담 목록 조회 권한이나 개별 상담 데이터가 필요하지 않다.
   * 실패하면 마지막 값을 두고 "갱신 실패"만 표시한다. 다음 주기에 다시 간다.
   */
  const hasOverview = overview !== null;
  React.useEffect(() => {
    // 오류 화면이 떠 있는 동안은 돌지 않는다. 보이지 않는 값을 갱신할 이유가 없다.
    if (!hasOverview || error) return;

    let active = true;
    const timer = window.setInterval(async () => {
      if (document.hidden) return;

      try {
        const response = await api.get<NonNullable<ChatbotStatisticsOverviewApiData["live"]>>(
          "/hospital-chatbot/statistics/live",
          undefined,
          { latestKey: "hospital-chatbot:statistics:live" },
        );

        if (!isApiSuccess(response)) throw new Error(response.error.message);
        if (!active) return;

        setOverview((current) =>
          current === null
            ? current
            : {
                ...current,
                live: normalizeChatbotStatisticsLive(response.data),
              },
        );
        setLiveStale(false);
      } catch (pollError) {
        if (!active || isApiRequestCanceledError(pollError)) return;
        setLiveStale(true);
      }
    }, LIVE_POLL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [hasOverview, error]);

  const refresh = React.useCallback(() => setVersion((current) => current + 1), []);

  return { overview, loading, refreshing, error, liveStale, refresh };
}
