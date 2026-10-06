"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hasPermission } from "@beaulab/auth";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  Info,
  InputField,
  Select,
  Spinner,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  Label,
} from "@beaulab/ui-admin";
import { useObjectUrl } from "@beaulab/ui-admin/hooks";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import { ImageUploadPreviewCard } from "@/components/common/ImageUploadPreviewCard";
import { OperationHistoryCard } from "@/components/common/OperationHistoryCard";
import { useOperationHistories } from "@/hooks/common/useOperationHistories";
import { useBannerResource } from "@/hooks/banner-exposure/useBannerResource";
import { api } from "@/lib/common/api";
import { getSession } from "@/lib/common/auth/session";
import { resolveMediaAssetUrl } from "@/lib/common/media";
import { usePageHeaderExtra } from "@/lib/common/routing/page-header-extra";
import {
  apiErrorMessage,
  bannerDate,
  BANNER_API,
  BANNER_PATH,
  CONNECTIONS,
  dateInput,
  PLACEMENTS,
  placementOf,
  TARGETS,
  type BannerDetail,
  type Placement,
  type TargetOption,
  type TargetType,
} from "@/lib/banner-exposure/types";
import { BannerTargetSearch } from "./BannerTargetSearch";
import { BannerPeriodField } from "./BannerPeriodField";

export default function BannerFormClient({ id, readOnly = false }: { id?: number; readOnly?: boolean }) {
  const params = useSearchParams();
  const resource = useBannerResource<BannerDetail>(id ? `${BANNER_API}/${id}` : null);
  const backParam = params.get("returnTo");
  const returnTo =
    backParam && (backParam === BANNER_PATH || backParam.startsWith(`${BANNER_PATH}?`))
      ? backParam
      : `${BANNER_PATH}?placement=${resource.data?.placement ?? placementOf(params.get("placement"))}`;
  if (id && resource.loading)
    return (
      <div className="flex min-h-72 items-center justify-center">
        <Spinner className="size-8 text-brand-500" />
      </div>
    );
  if (id && !resource.data)
    return (
      <div className="space-y-3">
        <ActionErrorBanner message={resource.error ?? "배너를 찾을 수 없습니다."} />
        <Button variant="outline" onClick={resource.refresh}>
          다시 조회
        </Button>
      </div>
    );
  return (
    <BannerForm
      key={id ?? "new"}
      detail={resource.data ?? undefined}
      placement={placementOf(params.get("placement"))}
      readOnly={readOnly}
      returnTo={returnTo}
    />
  );
}

function Field({
  label,
  htmlFor,
  children,
  required,
  horizontal = false,
  error,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  horizontal?: boolean;
  error?: string;
}) {
  return (
    <div
      data-banner-invalid={Boolean(error)}
      tabIndex={error ? -1 : undefined}
      className={
        horizontal ? "grid min-w-0 grid-cols-[6rem_minmax(0,1fr)] items-start gap-3" : "flex min-w-0 flex-col gap-2"
      }
    >
      <Label
        htmlFor={htmlFor}
        className={
          horizontal ? "mb-0 pt-2 text-xs font-semibold text-gray-500" : "mb-0 text-xs font-semibold text-gray-600"
        }
      >
        {label}
        {required ? <span className="ml-0.5 text-brand-500">*</span> : null}
      </Label>
      <div className="min-w-0">
        {children}
        {error ? (
          <p role="alert" className="mt-1.5 text-xs text-error-500">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function BannerForm({
  detail,
  placement,
  readOnly,
  returnTo,
  onClose,
  onSaved,
  onBusyChange,
}: {
  detail?: BannerDetail;
  placement: Placement;
  readOnly: boolean;
  returnTo: string;
  onClose?: () => void;
  onSaved?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const router = useRouter();
  const formRef = React.useRef<HTMLFormElement>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const clearFields = (...keys: string[]) =>
    setFieldErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => !keys.includes(key))));
  const [form, setForm] = React.useState({
    connection_type: detail?.connection_type === "EXHIBITION" ? "EXHIBITION" : "PAGE",
    target_type: detail?.target_type ?? "HOSPITAL",
    external_url: detail?.external_url ?? "",
    open_mode: detail?.open_mode ?? "IN_APP",
    status: detail?.status ?? "ACTIVE",
    start_at: dateInput(detail?.start_at),
    end_at: dateInput(detail?.end_at),
  });
  const [target, setTarget] = React.useState<TargetOption | null>(
    detail?.target_id ? { id: detail.target_id, name: detail.target_name ?? "연결 대상 없음" } : null,
  );
  const [category, setCategory] = React.useState<TargetOption | null>(
    detail?.category_id ? { id: detail.category_id, name: detail.category_name ?? "기획전 없음" } : null,
  );
  const [file, setFile] = React.useState<File | null>(null);
  const preview = useObjectUrl(file);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const focusError = React.useRef(false);
  const [submitAttempt, setSubmitAttempt] = React.useState(0);
  React.useEffect(() => {
    if (!focusError.current || (!error && !Object.values(fieldErrors).some(Boolean))) return;
    const frame = requestAnimationFrame(() => {
      focusError.current = false;
      const target = error
        ? errorRef.current
        : formRef.current?.querySelector<HTMLElement>('[data-banner-invalid="true"]');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [error, fieldErrors, submitAttempt]);
  const canEdit = hasPermission(
    getSession()?.auth,
    detail ? "beaulab.banner_exposure.update" : "beaulab.banner_exposure.create",
  );
  const disabled = readOnly || busy || saved || !canEdit;
  const isAd = form.connection_type === "AD";
  const currentPlacement = detail?.placement ?? placement;
  const history = useOperationHistories(detail ? `${BANNER_API}/${detail.id}/operation-histories` : null);
  const header = React.useMemo(
    () => (
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => router.push(returnTo)}>
          목록
        </Button>
        {readOnly ? (
          canEdit ? (
            <Button
              type="button"
              size="sm"
              variant="brand"
              onClick={() => router.push(`${BANNER_PATH}/${detail?.id}/edit?returnTo=${encodeURIComponent(returnTo)}`)}
            >
              수정
            </Button>
          ) : null
        ) : (
          <Button type="submit" form="banner-form" size="sm" variant="brand" disabled={disabled || isAd}>
            {busy ? "저장 중..." : "저장"}
          </Button>
        )}
      </div>
    ),
    [busy, canEdit, detail?.id, disabled, isAd, readOnly, returnTo, router],
  );
  usePageHeaderExtra(onClose ? null : header);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled || isAd) return;
    focusError.current = true;
    setSubmitAttempt((value) => value + 1);
    setError(null);
    const errors: Record<string, string> = {};
    if (!file && !detail?.image) errors.banner = "배너 이미지를 등록해 주세요.";
    if (!form.start_at || !form.end_at) errors.start_at = "게시기간을 선택해 주세요.";
    if (form.target_type !== "EXTERNAL" && !target) {
      errors.target_id = "연결 대상을 선택해 주세요.";
    }
    if (form.target_type === "EXTERNAL" && !form.external_url.trim()) {
      errors.external_url = "연결 URL을 입력해 주세요.";
    }
    if (form.connection_type === "EXHIBITION" && !category) {
      errors.category_id = "기획전을 선택해 주세요.";
    }
    if (!errors.start_at) {
      const begins = new Date(`${form.start_at}:00+09:00`).getTime();
      const ends = new Date(`${form.end_at}:00+09:00`).getTime();
      if (form.start_at !== dateInput(detail?.start_at) && begins < Date.now())
        errors.start_at = "시작 시각이 지났어요. 현재 이후의 시간을 선택해 주세요.";
      else if (ends < begins) errors.end_at = "종료 시각은 시작 시각 이후로 선택해 주세요.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    setError(null);
    const data = new FormData();
    data.append(
      "title",
      (form.target_type === "EXTERNAL" ? form.external_url.trim() : (target?.name ?? "")).slice(0, 255),
    );
    Object.entries(form).forEach(([key, value]) => {
      if (key === "start_at" || key === "end_at") {
        const original = detail?.[key];
        data.append(key, original && value === dateInput(original) ? original : `${value}:00+09:00`);
      } else data.append(key, value);
    });
    if (form.target_type !== "EXTERNAL" && target) data.append("target_id", String(target.id));
    if (form.connection_type === "EXHIBITION" && category) data.append("category_id", String(category.id));
    if (file) data.append("banner", file);
    if (detail) {
      data.append("_method", "PATCH");
      data.append("expected_updated_at", detail.updated_at);
    } else data.append("placement", currentPlacement);
    try {
      const response = await api.post<BannerDetail>(detail ? `${BANNER_API}/${detail.id}` : BANNER_API, data);
      if (!isApiSuccess(response)) {
        const details = response.error.details;
        const validation = details && typeof details === "object" && "errors" in details ? details.errors : null;
        const mapped: Record<string, string> = {};
        if (validation && typeof validation === "object") {
          for (const [key, messages] of Object.entries(validation)) {
            if (
              ["banner", "start_at", "end_at", "start_now", "target_id", "category_id", "external_url"].includes(key) &&
              Array.isArray(messages)
            ) {
              mapped[key === "start_now" ? "start_at" : key] = messages
                .filter((message): message is string => typeof message === "string")
                .join(" ");
            }
          }
        }
        if (Object.keys(mapped).length) setFieldErrors(mapped);
        else setError(apiErrorMessage(response.error));
        return;
      }
      setSaved(true);
      if (onSaved) onSaved();
      else router.push(returnTo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      ref={formRef}
      id="banner-form"
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex min-h-0 min-w-0 flex-col space-y-4"
    >
      {onClose ? (
        <ModalHeader className="shrink-0">
          <ModalTitle>
            {PLACEMENTS.find((item) => item.value === currentPlacement)?.label} {detail ? "수정" : "등록"}
          </ModalTitle>
        </ModalHeader>
      ) : null}
      <ModalBody
        className={
          onClose
            ? "max-h-[65vh] min-h-0 overflow-y-auto overscroll-y-none px-1 pb-1 [overflow-anchor:none] [scrollbar-gutter:stable]"
            : ""
        }
      >
        {error ? (
          <div ref={errorRef} tabIndex={-1} className="mb-4 scroll-mt-2 outline-none">
            <ActionErrorBanner message={error} />
          </div>
        ) : null}
        <div className="mb-5">
          <Field label="연결유형" required>
            <div className="flex gap-2" role="group" aria-label="연결유형">
              {CONNECTIONS.map(({ value, label }) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={form.connection_type === value ? "brand" : "outline"}
                  aria-pressed={form.connection_type === value}
                  disabled={disabled}
                  onClick={() => {
                    if (form.connection_type === value) return;
                    setForm({
                      ...form,
                      connection_type: value,
                      target_type: value === "EXHIBITION" ? "EVENT" : "HOSPITAL",
                      external_url: "",
                    });
                    setTarget(null);
                    setCategory(null);
                    setError(null);
                    setFieldErrors({});
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </Field>
        </div>
        {isAd ? (
          <div className="flex items-start gap-3 rounded-lg border border-brand-100 bg-brand-50/40 p-5">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-500" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900">승인된 광고는 자동으로 반영돼요</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                광고 구좌가 승인되면 노출/미노출 목록에 자동으로 반영돼요.
                <br />이 화면에서 직접 등록할 필요는 없어요.
              </p>
            </div>
          </div>
        ) : (
          <div
            className={
              onClose
                ? "flex min-w-0 flex-col gap-5"
                : "grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(440px,1fr)]"
            }
          >
            <div
              className="min-w-0 space-y-4"
              data-banner-invalid={Boolean(fieldErrors.banner)}
              tabIndex={fieldErrors.banner ? -1 : undefined}
            >
              <Field label="배너 이미지" htmlFor="banner-image" required>
                <ImageUploadPreviewCard
                  unframed
                  showHeader={false}
                  title="배너 이미지"
                  emptyTitle="배너 이미지를 등록해 주세요."
                  id="banner-image"
                  accept="image/png,image/jpeg,image/webp"
                  emptyDescription="JPG, PNG, WEBP · 최대 10MB"
                  objectUrl={preview ?? resolveMediaAssetUrl(detail?.image)}
                  disabled={disabled}
                  required
                  error={fieldErrors.banner}
                  aspect={currentPlacement === "MAIN_VERTICAL_BANNER" ? "square" : "video"}
                  onFileChange={(next) => {
                    if (
                      !["image/png", "image/jpeg", "image/webp"].includes(next.type) ||
                      next.size > 10 * 1024 * 1024
                    ) {
                      focusError.current = true;
                      setFieldErrors((previous) => ({
                        ...previous,
                        banner: "JPG, PNG, WEBP 형식의 10MB 이하 이미지를 선택해 주세요.",
                      }));
                      return;
                    }
                    setError(null);
                    clearFields("banner");
                    setFile(next);
                  }}
                />
              </Field>
              {detail && !onClose ? (
                <OperationHistoryCard
                  histories={history.histories}
                  meta={history.meta}
                  loading={history.loading}
                  error={history.error}
                  onPageChange={history.setPage}
                  formatDateTime={bannerDate}
                />
              ) : null}
            </div>
            <section className="min-w-0 space-y-5">
              <fieldset disabled={disabled} className="min-w-0 space-y-5">
                {form.connection_type === "EXHIBITION" ? (
                  <Field label="기획전" required error={fieldErrors.category_id}>
                    <BannerTargetSearch
                      type="CATEGORY"
                      value={category}
                      disabled={disabled}
                      onChange={(value) => {
                        setCategory(value);
                        setTarget(null);
                        clearFields("category_id", "target_id");
                      }}
                    />
                  </Field>
                ) : (
                  <Field label="연결 대상 유형" htmlFor="banner-target-type" required>
                    <Select
                      id="banner-target-type"
                      value={form.target_type}
                      options={TARGETS}
                      disabled={disabled}
                      showPlaceholderOption={false}
                      onChange={(value) => {
                        setForm({ ...form, target_type: value as TargetType, external_url: "" });
                        setTarget(null);
                        clearFields("target_id", "external_url");
                      }}
                    />
                  </Field>
                )}
                {form.target_type === "EXTERNAL" ? (
                  <div className="space-y-4">
                    <Field label="연결 URL" htmlFor="banner-url" required error={fieldErrors.external_url}>
                      <InputField
                        id="banner-url"
                        type="url"
                        value={form.external_url}
                        maxLength={2048}
                        placeholder="https://"
                        error={Boolean(fieldErrors.external_url)}
                        onChange={(event) => {
                          setForm({ ...form, external_url: event.target.value });
                          clearFields("external_url");
                        }}
                      />
                    </Field>
                    <Field label="열기 방식" htmlFor="banner-open-mode">
                      <Select
                        id="banner-open-mode"
                        value={form.open_mode}
                        options={[
                          { value: "IN_APP", label: "앱 내 웹뷰" },
                          { value: "BROWSER", label: "외부 브라우저" },
                        ]}
                        disabled={disabled}
                        showPlaceholderOption={false}
                        onChange={(value) => setForm({ ...form, open_mode: value as "IN_APP" | "BROWSER" })}
                      />
                    </Field>
                  </div>
                ) : (
                  <Field
                    label={
                      form.target_type === "HOSPITAL" ? "병의원" : form.target_type === "EVENT" ? "이벤트" : "공지사항"
                    }
                    required
                    error={fieldErrors.target_id}
                  >
                    <BannerTargetSearch
                      key={`${form.connection_type}-${form.target_type}-${category?.id ?? "none"}`}
                      type={form.target_type}
                      value={target}
                      categoryId={form.connection_type === "EXHIBITION" ? category?.id : undefined}
                      disabled={disabled || (form.connection_type === "EXHIBITION" && !category)}
                      onChange={(value) => {
                        setTarget(value);
                        clearFields("target_id");
                      }}
                    />
                  </Field>
                )}
                <Field label="게시기간" required error={fieldErrors.start_at || fieldErrors.end_at}>
                  <BannerPeriodField
                    start={form.start_at}
                    end={form.end_at}
                    disabled={disabled}
                    originalStart={dateInput(detail?.start_at)}
                    error={Boolean(fieldErrors.start_at || fieldErrors.end_at)}
                    onChange={(start_at, end_at) => {
                      setForm({ ...form, start_at, end_at });
                      clearFields("start_at", "end_at");
                    }}
                  />
                </Field>
                {target?.start_at || target?.end_at ? (
                  <p className="text-xs text-gray-500">
                    이벤트 기간: {bannerDate(target.start_at)} ~{" "}
                    {target.end_at ? bannerDate(target.end_at) : "종료일 없음"}
                  </p>
                ) : null}
              </fieldset>
            </section>
          </div>
        )}
      </ModalBody>
      {onClose ? (
        <ModalFooter className="shrink-0">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            취소
          </Button>
          <Button type="submit" variant="brand" disabled={disabled || isAd}>
            {busy ? <Spinner className="size-4" /> : detail ? "저장" : "등록"}
          </Button>
        </ModalFooter>
      ) : null}
    </form>
  );
}
