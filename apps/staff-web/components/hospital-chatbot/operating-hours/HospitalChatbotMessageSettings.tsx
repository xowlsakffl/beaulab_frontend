"use client";

import React from "react";
import { useHospitalChatbotPermissions } from "@/hooks/hospital-chatbot/useHospitalChatbotPermissions";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  TemplateVariableEditor,
  type TemplateMessagePart,
  InputField,
  FormTextArea as TextArea,
  SpinnerBlock,
  Plus,
  DeleteIconButton,
  Hash,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import {
  MESSAGE_SETTINGS_ENDPOINT,
  validateMessageSettings,
  type HospitalChatbotMessageSettings as Settings,
} from "@/lib/hospital-chatbot/message-settings";

const CONNECTION_VARIABLES = [{ key: "agent_name", label: "상담원명" }];
const AGENT_TOKEN = "{상담원명}";

function connectionMessageParts(value: string): TemplateMessagePart[] {
  return value
    .split(AGENT_TOKEN)
    .flatMap((text, index): TemplateMessagePart[] => [
      ...(index ? [{ type: "VARIABLE" as const, key: "agent_name" }] : []),
      ...(text ? [{ type: "TEXT" as const, text }] : []),
    ]);
}

export function HospitalChatbotMessageSettings({ mode = "messages" }: { mode?: "messages" | "macros" }) {
  const { canUpdateOperation } = useHospitalChatbotPermissions();
  const { showAlert } = useGlobalAlert();
  const [form, setForm] = React.useState<Settings | null>(null);
  const [savedForm, setSavedForm] = React.useState<Settings | null>(null);
  const isDirty =
    form !== null &&
    savedForm !== null &&
    (mode === "macros"
      ? JSON.stringify(form.macros) !== JSON.stringify(savedForm.macros)
      : form.welcome_message !== savedForm.welcome_message || form.connection_message !== savedForm.connection_message);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [revision, reload] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    setError(null);
  }, [mode]);
  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void api
      .get<Settings>(MESSAGE_SETTINGS_ENDPOINT)
      .then((response) => {
        if (!active) return;
        if (isApiSuccess(response)) {
          setForm(response.data);
          setSavedForm(response.data);
        } else setError(response.error.message || "문구 설정을 불러오지 못했습니다.");
      })
      .catch(() => {
        if (active) setError("문구 설정을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  async function save() {
    if (!canUpdateOperation || !form || !savedForm || saving) return;
    const source = mode === "macros" ? { ...savedForm, macros: form.macros } : { ...form, macros: savedForm.macros };
    const next = {
      ...source,
      welcome_message: source.welcome_message.trim(),
      connection_message: source.connection_message.trim(),
      macros: source.macros.map((macro) => ({ shortcut: macro.shortcut.trim(), content: macro.content.trim() })),
    };
    const invalid = validateMessageSettings(next);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload =
        mode === "macros"
          ? { macros: next.macros }
          : { welcome_message: next.welcome_message, connection_message: next.connection_message };
      const response = await api.put<Settings>(MESSAGE_SETTINGS_ENDPOINT, payload);
      if (!isApiSuccess(response)) {
        setError(response.error.message || "문구 설정을 저장하지 못했습니다.");
        return;
      }
      setForm(
        mode === "macros" ? { ...form, macros: response.data.macros } : { ...response.data, macros: form.macros },
      );
      setSavedForm(response.data);
      window.dispatchEvent(new Event("hospital-chatbot:message-settings-changed"));
      showAlert({
        variant: "success",
        title: "저장 완료",
        message: mode === "macros" ? "매크로 설정을 저장했습니다." : "안내문구를 저장했습니다.",
      });
    } catch {
      setError("문구 설정을 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="space-y-4" aria-label="상담 문구 설정">
      <div className="-mx-5 flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-gray-800">{mode === "macros" ? "매크로 설정" : "안내문구"}</h2>
          {isDirty && <span className="text-xs text-brand-500">저장되지 않은 변경사항</span>}
        </div>
        {!loading && (
          <div className="flex items-center gap-2">
            {!form && (
              <Button type="button" variant="outline" size="filter" onClick={reload}>
                다시 시도
              </Button>
            )}
            {form && canUpdateOperation && (
              <Button
                type="button"
                variant="brand"
                size="filter"
                disabled={!canUpdateOperation || saving || !isDirty}
                onClick={() => void save()}
              >
                {saving ? "저장 중..." : "저장"}
              </Button>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs leading-5 text-error-500">
          {error}
        </p>
      )}
      {loading ? (
        <SpinnerBlock className="min-h-40" label="문구 설정 불러오는 중" />
      ) : form ? (
        <>
          <section hidden={mode === "macros"} className="min-w-0 divide-y divide-gray-200">
            <div className="grid gap-4 py-4 @min-[700px]:grid-cols-[160px_minmax(0,1fr)] @min-[700px]:gap-5">
              <label htmlFor="chatbot-welcome" className="pt-2 text-xs font-medium text-gray-700">
                챗봇 첫 안내
              </label>
              <div className="min-w-0">
                <TextArea
                  id="chatbot-welcome"
                  value={form.welcome_message}
                  maxLength={2000}
                  rows={5}
                  disabled={!canUpdateOperation || saving}
                  placeholder="챗봇을 열었을 때 표시할 안내문구"
                  onChange={(welcome_message) => setForm({ ...form, welcome_message })}
                />
                <p className="mt-2 text-right text-xs text-gray-400 tabular-nums">
                  {form.welcome_message.length.toLocaleString()} / 2,000
                </p>
              </div>
            </div>
            <div className="grid gap-4 py-4 @min-[700px]:grid-cols-[160px_minmax(0,1fr)] @min-[700px]:gap-5">
              <div>
                <label htmlFor="chatbot-connection" className="block pt-2 text-xs font-medium text-gray-700">
                  상담 연결 인사
                </label>
              </div>
              <div className="min-w-0">
                <TemplateVariableEditor
                  id="chatbot-connection"
                  ariaLabel="상담 연결 인사"
                  value={connectionMessageParts(form.connection_message)}
                  variables={CONNECTION_VARIABLES}
                  className="[&_.tiptap]:text-[13px]"
                  disabled={!canUpdateOperation || saving}
                  placeholder="안녕하십니까. 뷰랩 상담사 {상담원명}입니다."
                  error={form.connection_message.length > 1000}
                  hint={
                    form.connection_message.length > 1000 ? "상담 연결 인사는 1,000자 이내로 입력해 주세요." : undefined
                  }
                  onChange={(parts) =>
                    setForm({
                      ...form,
                      connection_message: parts
                        .map((part) => (part.type === "TEXT" ? part.text : AGENT_TOKEN))
                        .join(""),
                    })
                  }
                />
                <div className="mt-1.5 flex justify-end">
                  <p className="text-right text-xs text-gray-400 tabular-nums">
                    {form.connection_message.length.toLocaleString()} / 1,000
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section hidden={mode === "messages"} className="min-w-0">
            <div className="flex items-center justify-between border-b border-gray-200 py-3">
              <h3 className="text-sm font-semibold text-gray-800">
                답변 매크로 <span className="ml-2 text-xs font-normal text-gray-400">{form.macros.length} / 50</span>
              </h3>
              <Button
                type="button"
                variant="brandOutline"
                size="filter"
                disabled={!canUpdateOperation || saving || form.macros.length >= 50}
                onClick={() => setForm({ ...form, macros: [...form.macros, { shortcut: "", content: "" }] })}
              >
                <Plus className="mr-1 size-4" />
                매크로 추가
              </Button>
            </div>
            <div className="hidden grid-cols-[180px_minmax(0,1fr)_36px] gap-4 border-b border-gray-100 bg-gray-50 px-4 py-3 text-xs font-medium text-gray-500 sm:grid">
              <span>명령어</span>
              <span>답변 내용</span>
              <span className="text-center">삭제</span>
            </div>
            <div className="divide-y divide-gray-100 px-4">
              {form.macros.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">등록된 매크로가 없습니다.</p>
              ) : (
                form.macros.map((macro, index) => (
                  <div key={index} className="grid items-start gap-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)_36px]">
                    <div>
                      <label htmlFor={`macro-key-${index}`} className="mb-2 block text-xs text-gray-500 sm:sr-only">
                        명령어
                      </label>
                      <div className="relative">
                        <Hash
                          aria-hidden
                          className="pointer-events-none absolute top-2 left-3 z-10 size-4 text-gray-400"
                        />
                        <InputField
                          id={`macro-key-${index}`}
                          className="pl-9"
                          value={macro.shortcut}
                          maxLength={30}
                          disabled={!canUpdateOperation || saving}
                          placeholder="명령어"
                          onChange={(event) =>
                            setForm({
                              ...form,
                              macros: form.macros.map((item, i) =>
                                i === index ? { ...item, shortcut: event.target.value } : item,
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor={`macro-content-${index}`} className="mb-2 block text-xs text-gray-500 sm:sr-only">
                        내용
                      </label>
                      <TextArea
                        id={`macro-content-${index}`}
                        value={macro.content}
                        maxLength={2000}
                        rows={2}
                        disabled={!canUpdateOperation || saving}
                        placeholder="답변 내용"
                        onChange={(content) =>
                          setForm({
                            ...form,
                            macros: form.macros.map((item, i) => (i === index ? { ...item, content } : item)),
                          })
                        }
                      />
                    </div>
                    <DeleteIconButton
                      className="self-start"
                      type="button"
                      title="매크로 삭제"
                      aria-label={`매크로 ${index + 1} 삭제`}
                      disabled={!canUpdateOperation || saving}
                      onClick={() => setForm({ ...form, macros: form.macros.filter((_, i) => i !== index) })}
                    />
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      ) : null}
    </section>
  );
}
