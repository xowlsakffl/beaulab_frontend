"use client";

import React from "react";
import { useHospitalChatbotPermissions } from "@/hooks/hospital-chatbot/useHospitalChatbotPermissions";
import { Clock3, MessageSquare, Hash } from "@beaulab/ui-admin";
import { isApiSuccess } from "@beaulab/types";
import { Button, SpinnerBlock, useGlobalAlert } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";
import { HospitalChatbotMessageSettings } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotMessageSettings";

import { HospitalChatbotForceCloseCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotForceCloseCard";
import { HospitalChatbotClosureDatesCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotClosureDatesCard";
import {
  HospitalChatbotWeeklyScheduleCard,
  HospitalChatbotLunchTime,
} from "@/components/hospital-chatbot/operating-hours/HospitalChatbotWeeklyScheduleCard";
import { HospitalChatbotPublicHolidays } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotPublicHolidays";
import { api, isApiRequestCanceledError } from "@/lib/common/api";
import {
  buildHospitalChatbotOperatingHoursPayload,
  emptyHospitalChatbotOperatingHoursForm,
  hasOpenDay,
  normalizeHospitalChatbotOperatingHours,
  validateHospitalChatbotOperatingHoursForm,
  type HospitalChatbotClosureDate,
  type HospitalChatbotDaySchedule,
  type HospitalChatbotOperatingHoursApi,
  type HospitalChatbotOperatingHoursForm,
} from "@/lib/hospital-chatbot/operating-hours";

export default function HospitalChatbotOperatingHoursPageClient() {
  const { canUpdateOperation } = useHospitalChatbotPermissions();
  const [section, setSection] = React.useState<"hours" | "messages" | "macros">("hours");
  const { showAlert } = useGlobalAlert();
  const [form, setForm] = React.useState<HospitalChatbotOperatingHoursForm>(emptyHospitalChatbotOperatingHoursForm);
  const [configured, setConfigured] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [savedForm, setSavedForm] = React.useState<HospitalChatbotOperatingHoursForm | null>(null);
  const isDirty = savedForm !== null && JSON.stringify(form) !== JSON.stringify(savedForm);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    // 같은 latestKey로 뒤이어 온 요청이 앞선 요청을 끊는다. 끊긴 쪽은 실패가 아니라
    // 화면의 주인이 바뀐 것이므로 에러로 보여 주면 안 된다(StrictMode의 이중 마운트 포함).
    let canceled = false;

    try {
      const response = await api.get<HospitalChatbotOperatingHoursApi>("/hospital-chatbot/operating-hours", undefined, {
        latestKey: "hospital-chatbot:operating-hours",
      });

      if (!isApiSuccess(response)) {
        setLoadError(response.error.message || "운영시간 설정을 불러오지 못했습니다.");
        return;
      }

      setForm(normalizeHospitalChatbotOperatingHours(response.data));
      setSavedForm(normalizeHospitalChatbotOperatingHours(response.data));
      setConfigured(response.data.configured);
    } catch (error) {
      if (isApiRequestCanceledError(error)) {
        canceled = true;
        return;
      }

      setLoadError("운영시간 설정을 불러오는 중 오류가 발생했습니다.");
    } finally {
      // 끊긴 요청이 로딩을 내리면 새 요청이 끝나기도 전에 빈 화면이 스친다.
      if (!canceled) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const changeForceClosed = React.useCallback((checked: boolean) => {
    setSaveError(null);
    setForm((current) => ({
      ...current,
      isForceClosed: checked,
      forceClosedReason: checked ? current.forceClosedReason : "",
    }));
  }, []);

  const changeForceClosedReason = React.useCallback((value: string) => {
    setSaveError(null);
    setForm((current) => ({ ...current, forceClosedReason: value }));
  }, []);

  const changeDay = React.useCallback((dayOfWeek: number, next: Partial<HospitalChatbotDaySchedule>) => {
    setSaveError(null);
    setForm((current) => ({
      ...current,
      weeklySchedule: current.weeklySchedule.map((day) => (day.dayOfWeek === dayOfWeek ? { ...day, ...next } : day)),
    }));
  }, []);

  const changeClosureDates = React.useCallback((closureDates: HospitalChatbotClosureDate[]) => {
    setSaveError(null);
    setForm((current) => ({ ...current, closureDates }));
  }, []);

  const submit = React.useCallback(async () => {
    if (!canUpdateOperation || saving) return;
    const localError = validateHospitalChatbotOperatingHoursForm(form);
    if (localError) {
      setSaveError(localError);
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const response = await api.put<HospitalChatbotOperatingHoursApi>(
        "/hospital-chatbot/operating-hours",
        buildHospitalChatbotOperatingHoursPayload(form),
      );

      if (!isApiSuccess(response)) {
        setSaveError(response.error.message || "운영시간 설정을 저장하지 못했습니다.");
        return;
      }

      setForm(normalizeHospitalChatbotOperatingHours(response.data));
      setSavedForm(normalizeHospitalChatbotOperatingHours(response.data));
      setConfigured(response.data.configured);
      showAlert({
        variant: "success",
        title: "운영시간 저장 완료",
        message: "병의원 챗봇의 상담원 연결 시간에 반영했습니다.",
      });
    } catch {
      setSaveError("운영시간 설정을 저장하는 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }, [canUpdateOperation, form, saving, showAlert]);

  if (loading) return <SpinnerBlock className="min-h-[320px]" label="운영시간 설정 불러오는 중" />;
  if (loadError) {
    return (
      <div className="space-y-4">
        <LoadErrorState title="운영시간 설정을 불러오지 못했습니다" message={loadError} />
        <div className="flex justify-center">
          <Button type="button" variant="brand" onClick={() => void load()}>
            다시 시도
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="@container min-w-0 rounded-lg border border-gray-200 bg-white">
      <div className="grid min-w-0 @min-[680px]:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-gray-200 p-3 @min-[680px]:border-r @min-[680px]:border-b-0">
          <div className="border-b border-gray-100 px-3 py-3 text-sm font-semibold text-gray-900">상담 운영 관리</div>
          <nav aria-label="상담 운영 관리 메뉴" className="mt-2">
            <ul className="grid grid-cols-2 gap-1 @min-[480px]:grid-cols-3 @min-[680px]:grid-cols-1">
              {(
                [
                  { key: "hours", label: "운영설정", icon: Clock3 },
                  { key: "messages", label: "안내문구", icon: MessageSquare },
                  { key: "macros", label: "매크로 설정", icon: Hash },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <li key={key}>
                  <button
                    type="button"
                    aria-current={section === key ? "page" : undefined}
                    className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${section === key ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
                    onClick={() => setSection(key)}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
        <div className="@container min-w-0">
          <section aria-label="운영시간 설정" className={section === "hours" ? "space-y-6" : "hidden"}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 pt-7 pb-6 md:px-9 sm:px-6 md:pt-9">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-gray-800">운영설정</h2>
                {!configured && <span className="text-xs text-gray-400">미설정</span>}
                {isDirty && <span className="text-xs text-brand-500">저장되지 않은 변경사항</span>}
              </div>
              {canUpdateOperation && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="brand"
                    disabled={!canUpdateOperation || saving || (configured && !isDirty)}
                    onClick={() => void submit()}
                  >
                    {saving ? "저장 중..." : "저장"}
                  </Button>
                </div>
              )}
            </div>
            <div className="px-5 md:px-9 sm:px-6">
              <HospitalChatbotForceCloseCard
                isForceClosed={form.isForceClosed}
                forceClosedReason={form.forceClosedReason}
                disabled={!canUpdateOperation || saving}
                onToggle={changeForceClosed}
                onReasonChange={changeForceClosedReason}
              />
            </div>
            {saveError && (
              <p role="alert" className="px-5 text-xs leading-5 text-error-500 md:px-9 sm:px-6">
                {saveError}
              </p>
            )}
            {!hasOpenDay(form) && <p className="text-xs text-gray-500">모든 요일이 휴무로 설정되어 있습니다.</p>}
            <div>
              <div className="border-b border-gray-200 px-5 pb-7 md:px-9 sm:px-6 md:pb-9">
                <h2 className="mb-6 text-lg font-semibold text-gray-900">운영시간</h2>
                <HospitalChatbotWeeklyScheduleCard
                  weeklySchedule={form.weeklySchedule}
                  disabled={!canUpdateOperation || saving}
                  onChange={changeDay}
                />
                <div className="mt-6">
                  <h3 className="mb-4 text-base font-semibold text-gray-800">점심시간</h3>
                  <HospitalChatbotLunchTime
                    startsAt={form.breakStartsAt ?? ""}
                    endsAt={form.breakEndsAt ?? ""}
                    disabled={!canUpdateOperation || saving}
                    onChange={(breakStartsAt, breakEndsAt) => {
                      setSaveError(null);
                      setForm((current) => ({ ...current, breakStartsAt, breakEndsAt }));
                    }}
                  />
                </div>
              </div>
              <div className="border-b border-gray-200 px-5 py-7 md:px-9 sm:px-6 md:py-9">
                <h2 className="mb-6 text-lg font-semibold text-gray-900">휴무일</h2>
                <HospitalChatbotPublicHolidays
                  value={form.publicHolidayCodes ?? []}
                  disabled={!canUpdateOperation || saving}
                  onChange={(publicHolidayCodes) => {
                    setSaveError(null);
                    setForm((current) => ({ ...current, publicHolidayCodes }));
                  }}
                />
                <div className="mt-6 min-w-0">
                  <HospitalChatbotClosureDatesCard
                    closureDates={form.closureDates}
                    disabled={!canUpdateOperation || saving}
                    onChange={changeClosureDates}
                  />
                </div>
              </div>
            </div>
          </section>
          <div hidden={section === "hours"} className="px-5 py-7 md:px-9 sm:px-6 md:py-9">
            <HospitalChatbotMessageSettings mode={section === "macros" ? "macros" : "messages"} />
          </div>
        </div>
      </div>
    </div>
  );
}
