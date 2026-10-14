"use client";

import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@beaulab/ui-admin";
import { SummaryCountCard } from "@/components/common/SummaryCountCard";
import { compactPostCommentCount, totalCount, type AccountUserDetail } from "@/lib/account-user/detail";

const metricLabelClassName =
  "flex min-h-8 items-center justify-center text-xs leading-4 font-medium break-keep text-gray-600";

export function ConsultationInfoCard({ user }: { user: AccountUserDetail }) {
  const router = useRouter();
  const accountUserId = Number(user.id ?? 0);
  const query = Number.isSafeInteger(accountUserId) && accountUserId > 0 ? `?account_user_id=${accountUserId}` : "";

  return (
    <Card>
      <CardHeader className="mb-5">
        <CardTitle>상담신청정보</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SummaryCountCard
            layout="center"
            label="이벤트 DB"
            labelClassName={metricLabelClassName}
            value={Number(user.consultation_info?.event_dbs ?? 0)}
            onClick={() => router.push(`/customer-db-manage/events${query}`)}
          />
          <SummaryCountCard
            layout="center"
            label="리얼모델 DB"
            labelClassName={metricLabelClassName}
            value={Number(user.consultation_info?.real_model_dbs ?? 0)}
            onClick={() => router.push(`/customer-db-manage/real-models${query}`)}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function ActivityInfoCard({ user }: { user: AccountUserDetail }) {
  const router = useRouter();
  const accountUserId = Number(user.id ?? 0);
  const validId = Number.isSafeInteger(accountUserId) && accountUserId > 0;
  const authorQuery = validId ? `?author_id=${accountUserId}` : "";
  const reportQuery = validId ? `?target_author_id=${accountUserId}` : "";
  const domains = [
    { label: "성형후기/댓글", key: "hospital_reviews", path: "surgery-reviews" },
    { label: "쁘띠후기/댓글", key: "treatment_reviews", path: "treatment-reviews" },
    { label: "토크/댓글", key: "talks", path: "talks" },
    { label: "병의원평가", key: "hospital_evaluations", path: "hospital-evaluations" },
  ] as const;

  return (
    <Card>
      <CardHeader className="mb-5">
        <CardTitle>활동정보</CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {domains.map(({ label, key, path }) => (
            <SummaryCountCard
              key={key}
              layout="center"
              label={label}
              labelClassName={metricLabelClassName}
              value={
                key === "hospital_evaluations"
                  ? totalCount(user.activity_info?.[key])
                  : compactPostCommentCount(user.activity_info?.[key])
              }
              onClick={() => router.push(`/post-manage/${path}${authorQuery}`)}
            />
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-5">
          <div className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">신고게시물</h3>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
              {domains.map(({ label, key, path }) => (
                <SummaryCountCard
                  key={key}
                  layout="center"
                  label={label}
                  labelClassName={metricLabelClassName}
                  value={
                    key === "hospital_evaluations"
                      ? totalCount(user.reported_info?.[key])
                      : compactPostCommentCount(user.reported_info?.[key])
                  }
                  onClick={() => router.push(`/reported-post-manage/${path}${reportQuery}`)}
                />
              ))}
              <SummaryCountCard
                layout="center"
                label="채팅"
                labelClassName={metricLabelClassName}
                value={totalCount(user.reported_info?.chats)}
                onClick={() => router.push(`/reported-post-manage/chats${reportQuery}`)}
              />
            </div>
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">경고횟수</h3>
            <SummaryCountCard
              layout="center"
              label="경고"
              labelClassName={metricLabelClassName}
              value={Number(user.reported_info?.warnings?.count ?? user.warning_count ?? 0)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
