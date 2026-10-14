"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  DataTable,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  SpinnerBlock,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { ALLOW_STATUS_BUTTON_CLASS_NAME } from "@/components/common/AllowStatusControls";
import { ListBoard } from "@/components/common/ListBoard";
import { PricingTabs } from "@/components/common/pricing/PricingTabs";
import { api } from "@/lib/common/api";
import { formatKoreaDateTime as dateText } from "@/lib/common/date-time";
import { EVENT_AD_PLACEMENT_GROUPS, type EventAdPlacementGroupKey } from "@/lib/hospital-event-ad/form";
import type { AdPricingRow, AdPricingState } from "@/lib/hospital-event-ad/pricing";

const tabs = EVENT_AD_PLACEMENT_GROUPS.map(({ key, label }) => ({ value: key, label }));
const head = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const cell = "px-3 py-4 text-theme-sm text-gray-700 align-middle";
const errorText = (error: unknown) => (error instanceof Error ? error.message : "요청을 처리하지 못했습니다.");
const priceError = (value: string | undefined) => {
  if (!value?.trim()) return "광고비용을 입력해 주세요.";
  const price = Number(value);
  return !Number.isSafeInteger(price) || price < 0 || price > 2000000000
    ? "0~2,000,000,000P 범위의 정수로 입력해 주세요."
    : undefined;
};

export function AdPricingPage() {
  const [group, setGroup] = React.useState<EventAdPlacementGroupKey>("main");
  const [state, setState] = React.useState<AdPricingState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<Record<string, string>>({});
  const [validationShown, setValidationShown] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [modal, setModal] = React.useState<"save" | "pending" | "cancel" | null>(null);
  const [scheduled, setScheduled] = React.useState(false);
  const [effectiveAt, setEffectiveAt] = React.useState("");
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [dateError, setDateError] = React.useState<string | null>(null);
  const editor = React.useRef<HTMLDivElement>(null);
  const receivedAt = React.useRef(0);
  const { showAlert } = useGlobalAlert();

  React.useEffect(() => {
    const controller = new AbortController();
    setState(null);
    setError(null);
    api
      .get<AdPricingState>("/ad-pricing", { group }, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        receivedAt.current = Date.now();
        setState(response.data);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(errorText(reason));
      });
    return () => controller.abort();
  }, [group, revision]);

  React.useEffect(() => {
    if (!state?.pending || saving) return;
    const delay =
      new Date(state.pending.effective_at).getTime() -
      new Date(state.server_time).getTime() -
      (Date.now() - receivedAt.current);
    const timer = setTimeout(
      () => {
        setModal(null);
        setRevision((value) => value + 1);
      },
      Math.min(2147483647, Math.max(1000, delay + 1000)),
    );
    return () => clearTimeout(timer);
  }, [state, saving]);

  function begin() {
    if (!state) return;
    setDraft(Object.fromEntries(state.rows.map((row) => [row.placement, String(row.price)])));
    setValidationShown(false);
    setError(null);
    setEditing(true);
  }

  function openSave() {
    setValidationShown(true);
    if (state?.rows.some((row) => priceError(draft[row.placement]))) {
      requestAnimationFrame(() => {
        const input = editor.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]');
        input?.scrollIntoView({ block: "center", behavior: "smooth" });
        input?.focus({ preventScroll: true });
      });
      return;
    }
    setScheduled(false);
    setEffectiveAt("");
    setModalError(null);
    setDateError(null);
    setModal("save");
  }

  async function save(cancel = false) {
    if (!state || saving) return;
    if (
      !cancel &&
      scheduled &&
      (!effectiveAt ||
        !Number.isFinite(new Date(`${effectiveAt}:00+09:00`).getTime()) ||
        new Date(`${effectiveAt}:00+09:00`).getTime() <= Date.now())
    ) {
      setDateError("예약 시각은 현재 시각 이후로 선택해 주세요.");
      return;
    }
    setSaving(true);
    setModalError(null);
    setDateError(null);
    try {
      const version = { group, lock_version: state.lock_version, current_version_id: state.current_version_id ?? 0 };
      const response = cancel
        ? await api.delete<AdPricingState>("/ad-pricing", { ...version, pending_id: state.pending?.id })
        : await api.put<AdPricingState>("/ad-pricing", {
            ...version,
            prices: Object.fromEntries(state.rows.map((row) => [row.placement, Number(draft[row.placement])])),
            effective_at: scheduled ? `${effectiveAt}:00+09:00` : null,
          });
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      receivedAt.current = Date.now();
      setState(response.data);
      setEditing(false);
      setModal(null);
      showAlert({
        variant: "success",
        title: cancel ? "예약 취소" : "광고비용 저장",
        message: cancel
          ? "광고비용 적용 예약을 취소했습니다."
          : scheduled
            ? "선택한 시각에 광고비용이 적용됩니다."
            : "광고 기본 비용이 적용되었습니다.",
      });
    } catch (reason) {
      setModalError(errorText(reason));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: "placement",
      header: "광고 위치",
      headerClassName: `${head} w-[40%]`,
      cellClassName: cell,
      render: (row: AdPricingRow) => row.label,
    },
    {
      key: "price",
      header: "기본 광고비용 (P)",
      headerClassName: `${head} w-[30%]`,
      cellClassName: cell,
      render: (row: AdPricingRow) =>
        editing ? (
          <InputField
            type="number"
            min="0"
            max="2000000000"
            step={1}
            className="max-w-40"
            aria-label={`${row.label} 기본 광고비용`}
            value={draft[row.placement] ?? ""}
            error={validationShown && !!priceError(draft[row.placement])}
            hint={validationShown ? priceError(draft[row.placement]) : undefined}
            onChange={(event) => setDraft((values) => ({ ...values, [row.placement]: event.target.value }))}
          />
        ) : (
          `${row.price.toLocaleString()} P`
        ),
    },
    {
      key: "updated",
      header: "최종수정일",
      headerClassName: `${head} w-[30%]`,
      cellClassName: cell,
      render: (row: AdPricingRow) => dateText(row.updated_at),
    },
  ];
  const changed = state?.rows.some((row) => draft[row.placement] !== String(row.price)) ?? false;

  return (
    <div className="space-y-5" ref={editor}>
      <PricingTabs items={tabs} value={group} onChange={setGroup} disabled={editing || saving} />
      {error && (
        <p role="alert" className="text-sm text-error-500">
          {error}
        </p>
      )}
      {!state && !error && <SpinnerBlock className="py-16" label="광고비용 불러오는 중" />}
      {state && (
        <ListBoard>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
            <h3 className="text-sm font-bold text-gray-900">기본값 설정</h3>
            <div className="flex gap-2">
              {editing ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                    disabled={saving}
                    onClick={() => {
                      setEditing(false);
                      setError(null);
                    }}
                  >
                    취소
                  </Button>
                  <Button
                    variant="brand"
                    size="sm"
                    className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                    disabled={saving || !changed}
                    onClick={openSave}
                  >
                    저장
                  </Button>
                </>
              ) : (
                <Button
                  variant="brand"
                  size="sm"
                  className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                  disabled={!!state.pending}
                  onClick={begin}
                >
                  수정
                </Button>
              )}
            </div>
          </div>
          {state.pending && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-brand-50 px-5 py-4 text-sm">
              <div>
                <span className="font-semibold">적용 예약</span>
                <span className="ml-3">{dateText(state.pending.effective_at)}</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                  onClick={() => setModal("pending")}
                >
                  예약 내용
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                  disabled={saving}
                  onClick={() => {
                    setModalError(null);
                    setModal("cancel");
                  }}
                >
                  예약 취소
                </Button>
              </div>
            </div>
          )}
          <DataTable
            rows={state.rows}
            columns={columns}
            getRowKey={(row) => row.placement}
            tableClassName="w-full table-fixed"
          />
        </ListBoard>
      )}
      <Modal
        isOpen={modal !== null}
        onClose={() => {
          if (!saving) setModal(null);
        }}
        className="mx-4 w-full max-w-xl"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>
              {modal === "save" ? "광고비용 적용" : modal === "cancel" ? "광고비용 예약 취소" : "광고비용 적용 예약"}
            </ModalTitle>
          </ModalHeader>
          <ModalBody>
            {modal === "save" && (
              <div className="space-y-4">
                <PricingTabs
                  items={[
                    { value: "NOW", label: "즉시 적용" },
                    { value: "LATER", label: "예약 적용" },
                  ]}
                  value={scheduled ? "LATER" : "NOW"}
                  disabled={saving}
                  onChange={(value) => {
                    setScheduled(value === "LATER");
                    setDateError(null);
                  }}
                />
                {scheduled && (
                  <div>
                    <Label htmlFor="ad-pricing-effective-at">적용 시각 (한국 시간)</Label>
                    <InputField
                      id="ad-pricing-effective-at"
                      type="datetime-local"
                      value={effectiveAt}
                      disabled={saving}
                      onChange={(event) => {
                        setEffectiveAt(event.target.value);
                        setDateError(null);
                      }}
                      error={!!dateError}
                      hint={dateError ?? undefined}
                    />
                  </div>
                )}
                <p className="text-sm text-gray-600">
                  적용 이후 새로 등록하는 광고의 기본 비용에 반영됩니다. 기존 광고의 비용은 유지됩니다.
                </p>
              </div>
            )}
            {modal === "pending" && (
              <>
                <p className="mb-4 text-sm text-gray-500">{dateText(state?.pending?.effective_at ?? null)}</p>
                <DataTable
                  rows={state?.pending?.rows ?? []}
                  getRowKey={(row) => row.placement}
                  columns={[
                    {
                      key: "placement",
                      header: "광고 위치",
                      headerClassName: head,
                      cellClassName: cell,
                      render: (row) => row.label,
                    },
                    {
                      key: "price",
                      header: "기본 광고비용 (P)",
                      headerClassName: head,
                      cellClassName: cell,
                      render: (row) => `${row.price.toLocaleString()} P`,
                    },
                  ]}
                />
              </>
            )}
            {modal === "cancel" && (
              <p className="text-sm text-gray-700">
                {dateText(state?.pending?.effective_at ?? null)} 적용 예약을 취소하시겠습니까?
              </p>
            )}
            {modalError && (
              <p role="alert" className="mt-3 text-sm text-error-500">
                {modalError}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              className={ALLOW_STATUS_BUTTON_CLASS_NAME}
              disabled={saving}
              onClick={() => setModal(null)}
            >
              {modal === "pending" ? "닫기" : "취소"}
            </Button>
            {modal !== "pending" && (
              <Button
                variant="brand"
                className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                disabled={saving}
                onClick={() => void save(modal === "cancel")}
              >
                {saving ? "처리 중..." : modal === "cancel" ? "예약 취소" : scheduled ? "예약 저장" : "즉시 저장"}
              </Button>
            )}
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
