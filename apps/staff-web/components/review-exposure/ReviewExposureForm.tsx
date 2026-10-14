"use client";

import React from "react";
import { HospitalReviewImagePreview } from "@/components/hospital-review/list/HospitalReviewImagePreview";
import { isApiSuccess } from "@beaulab/types";
import { Button, Label, ModalBody, ModalFooter, ModalHeader, ModalTitle } from "@beaulab/ui-admin";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { ExposureTargetSearch } from "@/components/common/exposure/ExposureTargetSearch";
import { ExposurePeriodField } from "@/components/common/exposure/ExposurePeriodField";
import { api } from "@/lib/common/api";
import { apiErrorMessage, dateInput, type TargetOption } from "@/lib/common/exposure";
import { REVIEW_API, PLACEMENT_LABELS, scopeParams, type ReviewDetail, type Scope } from "@/lib/review-exposure/types";

export function ReviewExposureForm({
  scope,
  detail,
  readOnly,
  onClose,
  onSaved,
  onBusyChange,
}: {
  scope: Scope;
  detail?: ReviewDetail;
  readOnly: boolean;
  onClose: () => void;
  onSaved: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [target, setTarget] = React.useState<TargetOption | null>(
    detail
      ? {
          id: detail.review_id,
          name: detail.name,
          hospital_name: detail.hospital_name,
        }
      : null,
  );
  const [start, setStart] = React.useState(dateInput(detail?.start_at));
  const [end, setEnd] = React.useState(dateInput(detail?.end_at));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const form = React.useRef<HTMLFormElement>(null);
  const lock = React.useRef(false);
  React.useEffect(() => {
    if (!error && !Object.keys(errors).length) return;
    form.current
      ?.querySelector<HTMLElement>('[data-form-error="true"]')
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [errors, error]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (lock.current || readOnly) return;
    const invalid: Record<string, string> = {};
    if (!target) invalid.hospital_review_id = "후기를 선택해 주세요.";
    if (!start || !end) invalid.start_at = "게시기간을 선택해 주세요.";
    else if (end < start) invalid.start_at = "종료 시각은 시작 시각 이후로 선택해 주세요.";
    setErrors(invalid);
    setError(null);
    if (Object.keys(invalid).length || !target) return;
    lock.current = true;
    setBusy(true);
    onBusyChange(true);
    try {
      const payload = {
        hospital_review_id: target.id,
        start_at:
          detail && start === dateInput(detail.start_at)
            ? detail.start_at
            : new Date(`${start}:00+09:00`).toISOString(),
        end_at: detail && end === dateInput(detail.end_at) ? detail.end_at : new Date(`${end}:00+09:00`).toISOString(),
        ...(detail ? { expected_updated_at: detail.updated_at } : scope),
      };
      const result = detail
        ? await api.patch(`${REVIEW_API}/${detail.id}`, payload)
        : await api.post(REVIEW_API, payload);
      if (isApiSuccess(result)) {
        onSaved();
        return;
      }
      const details = result.error.details;
      if (
        details &&
        typeof details === "object" &&
        "errors" in details &&
        details.errors &&
        typeof details.errors === "object"
      ) {
        const fields: Record<string, string> = {};
        for (const [key, value] of Object.entries(details.errors)) {
          const message = Array.isArray(value)
            ? value.filter((item): item is string => typeof item === "string").join(" ")
            : typeof value === "string"
              ? value
              : "";
          if (key === "hospital_review_id") fields.hospital_review_id = message;
          else if (key === "start_at" || key === "end_at") fields.start_at = message;
          else setError(apiErrorMessage(result.error));
        }
        setErrors(fields);
      } else setError(apiErrorMessage(result.error));
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      lock.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  };
  return (
    <form ref={form} onSubmit={submit} className="flex min-h-0 flex-col">
      <ModalHeader className="shrink-0">
        <ModalTitle>
          {PLACEMENT_LABELS[scope.placement]} {detail ? "수정" : "등록"}
        </ModalTitle>
      </ModalHeader>
      <ModalBody className="max-h-[65vh] min-h-0 overflow-y-auto overscroll-y-none px-1 pb-1 [overflow-anchor:none] [scrollbar-gutter:stable]">
        {error ? (
          <div data-form-error="true">
            <ActionErrorBanner message={error} />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-col gap-2" data-form-error={!!errors.hospital_review_id}>
          <Label className="mb-0 text-xs font-semibold text-gray-600">
            후기<span className="ml-0.5 text-brand-500">*</span>
          </Label>
          <ExposureTargetSearch
            type="REVIEW"
            renderImage={(item) => (
              <HospitalReviewImagePreview
                compact
                showCount={false}
                id={item.id}
                image={item.image ?? null}
                imageCount={item.image_count ?? 0}
              />
            )}
            endpoint={`${REVIEW_API}/targets`}
            scope={scopeParams(scope)}
            value={target}
            disabled={busy || readOnly}
            onChange={setTarget}
          />
          {errors.hospital_review_id ? (
            <p role="alert" className="text-xs text-error-500">
              {errors.hospital_review_id}
            </p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-2" data-form-error={!!errors.start_at}>
          <Label className="mb-0 text-xs font-semibold text-gray-600">
            게시기간<span className="ml-0.5 text-brand-500">*</span>
          </Label>
          <ExposurePeriodField
            start={start}
            end={end}
            originalStart={dateInput(detail?.start_at)}
            disabled={busy || readOnly}
            error={!!errors.start_at}
            onChange={(a, b) => {
              setStart(a);
              setEnd(b);
            }}
          />
          {errors.start_at ? (
            <p role="alert" className="text-xs text-error-500">
              {errors.start_at}
            </p>
          ) : null}
        </div>
      </ModalBody>
      <ModalFooter className="shrink-0">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>
          {readOnly ? "닫기" : "취소"}
        </Button>
        {!readOnly ? (
          <Button type="submit" size="sm" variant="brand" disabled={busy}>
            {busy ? "저장 중..." : detail ? "저장" : "등록"}
          </Button>
        ) : null}
      </ModalFooter>
    </form>
  );
}
