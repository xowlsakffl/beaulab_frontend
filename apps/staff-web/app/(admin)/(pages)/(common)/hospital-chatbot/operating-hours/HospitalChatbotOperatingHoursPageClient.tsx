"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import { Button, SpinnerBlock, useGlobalAlert } from "@beaulab/ui-admin";

import { LoadErrorState } from "@/components/common/LoadErrorState";

import { HospitalChatbotForceCloseCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotForceCloseCard";
import { HospitalChatbotClosureDatesCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotClosureDatesCard";
import { HospitalChatbotWeeklyScheduleCard } from "@/components/hospital-chatbot/operating-hours/HospitalChatbotWeeklyScheduleCard";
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
  const { showAlert } = useGlobalAlert();
  const [form, setForm] = React.useState<HospitalChatbotOperatingHoursForm>(emptyHospitalChatbotOperatingHoursForm);
  const [configured, setConfigured] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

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
      setConfigured(response.data.configured);
      showAlert({
        variant: "success",
        title: "운영시간 저장 완료",
        message: "병원 챗봇의 상담원 연결 시간에 반영했습니다.",
      });
    } catch {
      setSaveError("운영시간 설정을 저장하는 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }, [form, showAlert]);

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
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
        모든 병원에 공통으로 적용되는 상담원 연결 시간입니다. 기준 시간대는 한국 시간(Asia/Seoul)이며, Q&A는
        운영시간과 무관하게 항상 이용할 수 있습니다.
      </div>

      {form.isForceClosed ? (
        <div className="rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          상담원 연결이 중단된 상태입니다. 아래 스위치를 끄기 전까지 병원 관리자는 상담원과 연결할 수 없습니다.
        </div>
      ) : null}

      <HospitalChatbotForceCloseCard
        isForceClosed={form.isForceClosed}
        forceClosedReason={form.forceClosedReason}
        disabled={saving}
        onToggle={changeForceClosed}
        onReasonChange={changeForceClosedReason}
      />

      {!configured || !hasOpenDay(form) ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          현재 설정으로는 상담원 연결이 계속 닫힙니다. 운영 요일을 하나 이상 켜고 시간을 입력해 주세요.
        </div>
      ) : null}

      <HospitalChatbotWeeklyScheduleCard weeklySchedule={form.weeklySchedule} disabled={saving} onChange={changeDay} />
      <HospitalChatbotClosureDatesCard closureDates={form.closureDates} disabled={saving} onChange={changeClosureDates} />

      {saveError ? (
        <p role="alert" className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">
          {saveError}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={saving} onClick={() => void load()}>
          되돌리기
        </Button>
        <Button type="button" variant="brand" disabled={saving} onClick={() => void submit()}>
          {saving ? "저장 중..." : "저장"}
        </Button>
      </div>
    </div>
  );
}
