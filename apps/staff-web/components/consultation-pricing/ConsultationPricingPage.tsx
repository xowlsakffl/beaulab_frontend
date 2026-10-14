"use client";

import React from "react";
import { Plus, DeleteIconButton } from "@beaulab/ui-admin";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  FormCheckbox,
  DataTable,
  InputField,
  Label,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  SpinnerBlock,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { ALLOW_STATUS_BUTTON_CLASS_NAME } from "@/components/common/AllowStatusControls";
import { ListBoard } from "@/components/common/ListBoard";
import { PricingTabs as Tabs } from "@/components/common/pricing/PricingTabs";
import { formatKoreaDateTime as dateText } from "@/lib/common/date-time";
import type { PricingDivision, PricingRange, PricingState, PricingType } from "@/lib/consultation-pricing/types";

const types: { value: PricingType; label: string }[] = [
  { value: "EVENT", label: "이벤트" },
  { value: "REMOTE", label: "비대면상담" },
];
const divisions: { value: PricingDivision; label: string }[] = [
  { value: "SURGERY", label: "성형" },
  { value: "TREATMENT", label: "쁘띠" },
  { value: "PROMOTION", label: "기획전" },
];
const errorText = (e: unknown) => (e instanceof Error ? e.message : "요청을 처리하지 못했습니다.");
const tableHead = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
const tableCell = "px-3 py-4 text-theme-sm text-gray-700 align-middle";

export function ConsultationPricingPage() {
  const [type, setType] = React.useState<PricingType>("EVENT");
  const [division, setDivision] = React.useState<PricingDivision>("SURGERY");
  const [categoryId, setCategoryId] = React.useState(0);
  const [categoriesByDivision, setCategoriesByDivision] = React.useState<
    Partial<Record<PricingDivision, PricingState["categories"]>>
  >({});
  const [state, setState] = React.useState<PricingState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [validationShown, setValidationShown] = React.useState(false);
  const editorRef = React.useRef<HTMLDivElement>(null);
  const [saving, setSaving] = React.useState(false);
  const [revision, setRevision] = React.useState(0);
  const [mode, setMode] = React.useState<"DEFAULT" | "CUSTOM">("CUSTOM");
  const [ranges, setRanges] = React.useState<PricingRange[]>([]);
  const [fixed, setFixed] = React.useState("");
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [scheduled, setScheduled] = React.useState(false);
  const [effectiveAt, setEffectiveAt] = React.useState("");
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [newUpper, setNewUpper] = React.useState("");
  const [newPrice, setNewPrice] = React.useState("");
  const [removeIndex, setRemoveIndex] = React.useState<number | null>(null);
  const [pendingOpen, setPendingOpen] = React.useState(false);
  const { showAlert } = useGlobalAlert();
  const query = React.useMemo(() => ({ type, division, category_id: categoryId }), [type, division, categoryId]);

  React.useEffect(() => {
    const controller = new AbortController();
    setState(null);
    setError(null);
    api
      .get<PricingState>("/consultation-pricing", query, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!isApiSuccess(response)) throw new Error(response.error.message);
        setState(response.data);
        if (query.type === "EVENT") {
          setCategoriesByDivision((current) => ({ ...current, [query.division]: response.data.categories }));
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e));
      });
    return () => controller.abort();
  }, [query, revision]);

  React.useEffect(() => {
    if (!state?.pending?.effective_at) return;
    const delay = new Date(state.pending.effective_at).getTime() - new Date(state.server_time).getTime();
    const timer = setTimeout(
      () => setRevision((value) => value + 1),
      Math.min(2147483647, Math.max(1000, delay + 1000)),
    );
    return () => clearTimeout(timer);
  }, [state]);

  function begin() {
    if (!state) return;
    setMode(categoryId === 0 ? "CUSTOM" : state.current.mode);
    setRanges(state.custom_ranges ?? state.current.ranges ?? []);
    setFixed(state.current.fixed_price === null ? "" : String(state.current.fixed_price));
    setEditing(true);
    setValidationShown(false);
    setError(null);
  }

  const fixedError =
    fixed !== "" && Number.isSafeInteger(Number(fixed)) && Number(fixed) >= 0
      ? undefined
      : "단가를 0 이상의 정수로 입력해 주세요.";
  const rangeErrors = ranges.map((row, index) => {
    const previous = index ? ranges[index - 1].upper : 0;
    let upper: string | undefined;
    if (index < ranges.length - 1) {
      if (row.upper === null || !Number.isSafeInteger(row.upper)) upper = "구간의 최대 금액을 입력해 주세요.";
      else if (Number.isFinite(previous) && row.upper <= (previous ?? 0))
        upper = `${((previous ?? 0) / 10000).toLocaleString()}만원보다 큰 금액을 입력해 주세요.`;
    } else if (row.upper !== null) upper = "마지막 구간은 상한 없이 설정해 주세요.";
    return {
      upper,
      price: row.price < 0 || !Number.isSafeInteger(row.price) ? "단가를 0 이상의 정수로 입력해 주세요." : undefined,
    };
  });

  function validate() {
    const invalid =
      type !== "EVENT" ? !!fixedError : mode !== "DEFAULT" && rangeErrors.some((row) => row.upper || row.price);
    setValidationShown(true);
    if (invalid) {
      requestAnimationFrame(() => {
        const input = editorRef.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]');
        input?.scrollIntoView({ block: "center", behavior: "smooth" });
        input?.focus({ preventScroll: true });
      });
    }
    return !invalid;
  }

  async function save(cancel = false) {
    if (!state || saving) return;
    if (!cancel && scheduled && (!effectiveAt || new Date(`${effectiveAt}:00+09:00`).getTime() <= Date.now())) {
      setModalError("예약 시각은 현재 시각 이후로 선택해 주세요.");
      return;
    }
    setSaving(true);
    setModalError(null);
    setError(null);
    try {
      const payload = {
        ...query,
        lock_version: state.lock_version,
        pending_id: state.pending?.id,
        mode,
        ranges: type === "EVENT" && mode === "CUSTOM" ? ranges : null,
        fixed_price: type !== "EVENT" ? Number(fixed) : null,
        effective_at: scheduled ? `${effectiveAt}:00+09:00` : null,
      };
      const response = cancel
        ? await api.delete<PricingState>("/consultation-pricing", {
            ...query,
            lock_version: state.lock_version,
            pending_id: state.pending?.id,
          })
        : await api.put<PricingState>("/consultation-pricing", payload);
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      setState(response.data);
      setEditing(false);
      setSaveOpen(false);
      showAlert({
        variant: "success",
        title: cancel ? "예약 취소" : "단가 저장",
        message: cancel
          ? "단가 적용 예약을 취소했습니다."
          : scheduled
            ? "선택한 시각에 단가가 적용됩니다."
            : "단가가 적용되었습니다.",
      });
    } catch (e) {
      if (cancel) setError(errorText(e));
      else setModalError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const displayedRanges = editing
    ? mode === "DEFAULT"
      ? (state?.default_table?.ranges ?? [])
      : ranges
    : (state?.current.ranges ?? []);
  const custom = categoryId === 0 || (editing ? mode : state?.current.mode) === "CUSTOM";
  return (
    <div className="space-y-5">
      <Modal isOpen={pendingOpen} onClose={() => setPendingOpen(false)} className="mx-4 w-full max-w-xl">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>단가 적용 예약</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="mb-4 text-sm text-gray-500">{dateText(state?.pending?.effective_at ?? null)}</p>
            {type === "EVENT" ? (
              <DataTable
                rows={(state?.pending_table?.ranges ?? []).map((row, index, all) => ({
                  ...row,
                  index,
                  lower: index ? all[index - 1].upper : 0,
                }))}
                getRowKey={(row) => row.index}
                columns={[
                  {
                    key: "range",
                    header: "가격 구간 (만원)",
                    render: (row) =>
                      `${(row.lower ?? 0) / 10000}${row.index ? " 초과" : ""} ~ ${row.upper === null ? "상한 없음" : `${row.upper / 10000} 이하`}`,
                  },
                  { key: "price", header: "상담신청 단가 (P)", render: (row) => `${row.price.toLocaleString()} P` },
                ]}
              />
            ) : (
              <p className="text-xl font-semibold">{state?.pending_table?.fixed_price?.toLocaleString()} P</p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setPendingOpen(false)}>
              닫기
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal isOpen={removeIndex !== null} onClose={() => setRemoveIndex(null)} className="mx-4 w-full max-w-md">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>가격 구간 삭제</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <p className="text-sm text-gray-700">삭제한 구간은 다음 구간과 합쳐지며, 다음 구간의 단가가 적용됩니다.</p>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setRemoveIndex(null)}>
              취소
            </Button>
            <Button
              variant="brand"
              onClick={() => {
                setRanges((rows) => rows.filter((_, index) => index !== removeIndex));
                setRemoveIndex(null);
              }}
            >
              삭제
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <div className="space-y-2">
        <Tabs
          items={types}
          value={type === "REAL_MODEL" ? "EVENT" : type}
          disabled={editing || saving}
          onChange={(v) => {
            setType(v);
            setCategoryId(0);
          }}
        />
        {type === "REMOTE" ? (
          <Tabs
            items={[{ value: 0, label: "기본값 설정" }]}
            value={0}
            disabled={editing || saving}
            onChange={setCategoryId}
          />
        ) : (
          <>
            <Tabs
              items={divisions}
              value={division}
              disabled={editing || saving}
              onChange={(v) => {
                setType("EVENT");
                setDivision(v);
                setCategoryId(0);
              }}
            />
            <Tabs<string>
              items={[
                { value: "0", label: "기본값 설정" },
                ...(division === "PROMOTION" ? [{ value: "REAL_MODEL", label: "리얼모델" }] : []),
                ...(categoriesByDivision[division] ?? [])
                  .filter((c) => division !== "PROMOTION" || c.name !== "리얼모델")
                  .map((c) => ({ value: String(c.id), label: c.name })),
              ]}
              value={type === "REAL_MODEL" ? "REAL_MODEL" : String(categoryId)}
              disabled={editing || saving}
              onChange={(value) => {
                setType(value === "REAL_MODEL" ? "REAL_MODEL" : "EVENT");
                setCategoryId(value === "REAL_MODEL" ? 0 : Number(value));
              }}
            />
          </>
        )}
      </div>
      {error && (
        <div role="alert" className="text-sm text-error-500">
          {error}
        </div>
      )}
      {!state && !error && <SpinnerBlock className="py-16" label="단가 불러오는 중" />}
      {state && (
        <div ref={editorRef}>
          <ListBoard>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
              <div className="space-y-3">
                <h3 className="flex min-h-10 items-center text-sm font-bold text-gray-900">
                  {type === "EVENT" ? "가격 구간별 단가" : "상담신청 단가"}
                </h3>
                {type === "EVENT" && categoryId !== 0 && (
                  <FormCheckbox
                    label="기본값 사용"
                    checked={(editing ? mode : state.current.mode) === "DEFAULT"}
                    disabled={!editing || saving}
                    onChange={(checked) => {
                      setMode(checked ? "DEFAULT" : "CUSTOM");
                      setValidationShown(false);
                    }}
                  />
                )}
              </div>
              <div className="ml-auto flex gap-2">
                {editing ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                      onClick={() => {
                        setEditing(false);
                        setError(null);
                      }}
                    >
                      취소
                    </Button>
                    {type === "EVENT" && custom && (
                      <Button
                        size="sm"
                        variant="outline"
                        className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                        onClick={() => {
                          setNewUpper("");
                          setNewPrice("");
                          setModalError(null);
                          setAddOpen(true);
                        }}
                      >
                        <Plus size={16} />
                        구간 추가
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="brand"
                      disabled={saving}
                      className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                      onClick={() => {
                        if (!validate()) return;
                        setScheduled(false);
                        setModalError(null);
                        setSaveOpen(true);
                      }}
                    >
                      저장
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    className={ALLOW_STATUS_BUTTON_CLASS_NAME}
                    variant="brand"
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
                  <span className="ml-3">
                    {state.pending.mode === "DEFAULT"
                      ? "기본값 사용"
                      : type === "EVENT"
                        ? `${state.pending.ranges?.length ?? 0}개 구간`
                        : `${state.pending.fixed_price?.toLocaleString()} P`}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPendingOpen(true)}>
                    예약 내용
                  </Button>
                  <Button variant="outline" size="sm" disabled={saving} onClick={() => void save(true)}>
                    예약 취소
                  </Button>
                </div>
              </div>
            )}
            {type === "EVENT" ? (
              <DataTable
                rows={displayedRanges.map((row, index) => ({ ...row, index }))}
                getRowKey={(row) => row.index}
                columns={[
                  {
                    key: "range",
                    header: "가격 구간 (만원)",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: (row) => (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>
                          {row.index === 0 ? "0" : `${(displayedRanges[row.index - 1].upper ?? 0) / 10000} 초과`} ~
                        </span>
                        {row.upper === null ? (
                          <span>상한 없음</span>
                        ) : editing && custom ? (
                          <>
                            <InputField
                              type="number"
                              min="0"
                              step={1}
                              aria-label={`${row.index + 1}번째 구간 상한 (만원)`}
                              value={Number.isFinite(row.upper) ? row.upper / 10000 : ""}
                              error={validationShown && !!rangeErrors[row.index]?.upper}
                              hint={validationShown ? rangeErrors[row.index]?.upper : undefined}
                              className="max-w-28"
                              onChange={(e) =>
                                setRanges((rows) =>
                                  rows.map((r, i) =>
                                    i === row.index
                                      ? {
                                          ...r,
                                          upper:
                                            e.target.value === "" ? NaN : Math.round(Number(e.target.value) * 10000),
                                        }
                                      : r,
                                  ),
                                )
                              }
                            />
                            <span>이하</span>
                          </>
                        ) : (
                          <span>{row.upper / 10000} 이하</span>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: "price",
                    header: "상담신청 단가 (P)",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: (row) =>
                      editing && custom ? (
                        <InputField
                          type="number"
                          min="0"
                          step={1}
                          aria-label={`${row.index + 1}번째 구간 단가`}
                          value={Number.isFinite(row.price) ? row.price : ""}
                          error={validationShown && !!rangeErrors[row.index]?.price}
                          hint={validationShown ? rangeErrors[row.index]?.price : undefined}
                          className="max-w-40"
                          onChange={(e) =>
                            setRanges((rows) =>
                              rows.map((r, i) =>
                                i === row.index
                                  ? { ...r, price: e.target.value === "" ? NaN : Number(e.target.value) }
                                  : r,
                              ),
                            )
                          }
                        />
                      ) : (
                        `${row.price.toLocaleString()} P`
                      ),
                  },
                  {
                    key: "effective",
                    header: "적용일",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: () => dateText(state.current.effective_at),
                  },
                  ...(editing && custom
                    ? [
                        {
                          key: "delete",
                          header: "",
                          render: (row: PricingRange & { index: number }) =>
                            row.upper !== null && (
                              <DeleteIconButton
                                type="button"
                                title="다음 구간과 합치기"
                                aria-label="다음 구간과 합치기"
                                onClick={() => {
                                  setRemoveIndex(row.index);
                                }}
                              />
                            ),
                        },
                      ]
                    : []),
                ]}
              />
            ) : (
              <DataTable
                rows={[state.current]}
                getRowKey={() => type}
                columns={[
                  {
                    key: "range",
                    header: "가격 구간 (만원)",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: () => "전체",
                  },
                  {
                    key: "price",
                    header: "상담신청 단가 (P)",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: (row) =>
                      editing ? (
                        <InputField
                          type="number"
                          min="0"
                          step={1}
                          value={fixed}
                          error={validationShown && !!fixedError}
                          hint={validationShown ? fixedError : undefined}
                          className="max-w-40"
                          onChange={(e) => setFixed(e.target.value)}
                          aria-label="상담신청 단가"
                        />
                      ) : row.fixed_price === null ? (
                        "미설정"
                      ) : (
                        `${row.fixed_price.toLocaleString()} P`
                      ),
                  },
                  {
                    key: "effective",
                    header: "적용일",
                    headerClassName: tableHead,
                    cellClassName: tableCell,
                    render: (row) => dateText(row.effective_at),
                  },
                ]}
              />
            )}
          </ListBoard>
        </div>
      )}
      <Modal
        isOpen={saveOpen}
        onClose={() => {
          if (!saving) setSaveOpen(false);
        }}
        className="mx-4 w-full max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>단가 적용</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <div className="space-y-4">
              <Tabs
                items={[
                  { value: "NOW", label: "즉시 적용" },
                  { value: "LATER", label: "예약 적용" },
                ]}
                value={scheduled ? "LATER" : "NOW"}
                disabled={saving}
                onChange={(v) => setScheduled(v === "LATER")}
              />
              {scheduled && (
                <div className="space-y-2">
                  <Label>적용 시각 (한국 시간)</Label>
                  <InputField
                    type="datetime-local"
                    aria-label="적용 시각 (한국 시간)"
                    disabled={saving}
                    value={effectiveAt}
                    onChange={(e) => setEffectiveAt(e.target.value)}
                  />
                </div>
              )}
              {modalError && (
                <p role="alert" className="text-sm text-error-500">
                  {modalError}
                </p>
              )}
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" disabled={saving} onClick={() => setSaveOpen(false)}>
              취소
            </Button>
            <Button variant="brand" disabled={saving} onClick={() => void save()}>
              {saving ? "저장 중" : scheduled ? "예약 저장" : "즉시 저장"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} className="mx-4 w-full max-w-md">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>구간 추가</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>새 구간 상한 (만원)</Label>
                <InputField
                  type="number"
                  min="1"
                  aria-label="새 구간 상한 (만원)"
                  value={newUpper}
                  onChange={(e) => setNewUpper(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>상담신청 단가 (P)</Label>
                <InputField type="number" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
              </div>
              {modalError && (
                <p role="alert" className="text-sm text-error-500">
                  {modalError}
                </p>
              )}
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              취소
            </Button>
            <Button
              variant="brand"
              onClick={() => {
                const upper = Number(newUpper) * 10000;
                const price = Number(newPrice);
                if (
                  !newUpper ||
                  !newPrice ||
                  upper <= 0 ||
                  !Number.isSafeInteger(upper) ||
                  price < 0 ||
                  !Number.isSafeInteger(price) ||
                  ranges.some((r) => r.upper === upper)
                ) {
                  setModalError("중복되지 않는 구간 상한과 단가를 입력해 주세요.");
                  return;
                }
                setRanges((rows) =>
                  [...rows, { upper, price }].sort((a, b) => (a.upper ?? Infinity) - (b.upper ?? Infinity)),
                );
                setAddOpen(false);
              }}
            >
              추가
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </div>
  );
}
