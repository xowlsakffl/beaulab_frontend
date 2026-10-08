"use client";

import React from "react";
import {
  Button,
  FormCheckbox,
  FormTextArea,
  HelpPopover,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  SegmentedTabs,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { analyzeWords, createWords, errorMessage, HarmfulWordError, mutateWords } from "@/lib/harmful-word/api";
import { MODES, SCOPES, type WordAnalysis, type WordRow, type WordSettings } from "@/lib/harmful-word/types";

export function HarmfulWordModal({ row, onClose }: { row: WordRow | null; onClose: () => void }) {
  const [text, setText] = React.useState(row?.word ?? "");
  const [settings, setSettings] = React.useState<WordSettings>(
    row ?? {
      scopes: ["REVIEW", "TALK", "EVALUATION", "COMMENT"],
      matching_mode: "CONTAINS",
      detect_variants: false,
      status: "ACTIVE",
      exceptions: [],
    },
  );
  const [exceptions, setExceptions] = React.useState(row?.exceptions.join("\n") ?? "");
  const [analysisResult, setAnalysis] = React.useState<{ text: string; data: WordAnalysis } | null>(null);
  const analysis = analysisResult?.text === text ? analysisResult.data : null;
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const busy = React.useRef(false);
  const errorRef = React.useRef<HTMLParagraphElement>(null);
  const { showAlert } = useGlobalAlert();
  const id = React.useId();
  React.useEffect(() => {
    if (row || !text.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setChecking(true);
      analyzeWords(text, controller.signal)
        .then((value) => {
          if (!controller.signal.aborted) setAnalysis({ text, data: value });
        })
        .catch((reason) => {
          if (!controller.signal.aborted) setError(errorMessage(reason));
        })
        .finally(() => {
          if (!controller.signal.aborted) setChecking(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [row, text]);
  React.useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  const fieldError = (key: string) =>
    Object.entries(fields).find(([field]) => field === key || field.startsWith(`${key}.`))?.[1];
  const change = (patch: Partial<WordSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
    setError(null);
    setFields({});
  };
  const changeText = (value: string) => {
    setText(value);
    setAnalysis(null);
    setChecking(false);
    setError(null);
    setFields({});
  };
  const singleEntryInvalid = !row && !!analysis && analysis.items.length !== 1;
  const wordError =
    fieldError(row ? "word" : "text") ??
    (!row && analysis
      ? singleEntryInvalid
        ? "한 개의 단어만 입력해 주세요."
        : (analysis.items[0]?.error ?? (analysis.duplicate_count ? "이미 등록된 금지어입니다." : undefined))
      : undefined);
  const canSave =
    text.trim() &&
    settings.scopes.length &&
    !singleEntryInvalid &&
    (row || (analysis && analysis.new_count > 0 && !analysis.invalid_count));

  async function save() {
    if (busy.current || !canSave) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    setFields({});
    try {
      const data = {
        ...settings,
        exceptions: exceptions
          .split(/[\n,]+/)
          .map((value) => value.trim())
          .filter(Boolean),
      };
      let message = "금지어를 수정했습니다.";
      if (row)
        await mutateWords({
          ...data,
          operation: "edit",
          word: text,
          items: [{ id: row.id, lock_version: row.lock_version }],
        });
      else {
        const result = await createWords({ ...data, text });
        message = result.created ? "금지어를 등록했습니다." : "이미 등록된 금지어입니다.";
      }
      showAlert({ variant: "success", title: "금지어 설정 완료", message });
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
      if (reason instanceof HarmfulWordError) {
        setFields(reason.fields);
      }
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!busy.current) onClose();
      }}
      className="max-w-xl"
    >
      <ModalPanel className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <ModalHeader className="shrink-0">
          <ModalTitle>금지어 {row ? "수정" : "등록"}</ModalTitle>
        </ModalHeader>
        <ModalBody className="min-h-0 overflow-y-auto overscroll-contain px-1 pb-1">
          <div className="space-y-5">
            {error && (
              <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-error-500 outline-none">
                {error}
              </p>
            )}
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <span id={`${id}-mode-label`} className="text-sm font-medium text-gray-700">
                  차단 기준
                </span>
                <HelpPopover label="차단 기준 안내">
                  <div className="space-y-2">
                    <p>
                      <strong className="font-medium text-gray-900">포함하면 차단:</strong> ‘바보’ 등록 시
                      ‘바보같다’처럼 다른 글자와 붙어 있어도 차단합니다.
                    </p>
                    <p>
                      <strong className="font-medium text-gray-900">단독 사용만 차단:</strong> ‘바보!’는 차단하고
                      ‘바보같다’는 허용합니다.
                    </p>
                  </div>
                </HelpPopover>
              </div>
              <div role="group" aria-labelledby={`${id}-mode-label`}>
                <SegmentedTabs
                  variant="buttons"
                  value={settings.matching_mode}
                  items={MODES.map((mode) => ({ ...mode, disabled: saving }))}
                  onValueChange={(value) => change({ matching_mode: value as WordSettings["matching_mode"] })}
                  tabClassName="h-10 px-2"
                />
              </div>
            </div>
            <div>
              <Label htmlFor={`${id}-word`}>금지어</Label>
              <InputField
                id={`${id}-word`}
                value={text}
                disabled={saving}
                maxLength={50}
                error={!!wordError}
                hint={wordError}
                autoFocus
                onChange={(e) => changeText(e.target.value)}
              />
            </div>
            <fieldset disabled={saving}>
              <legend className="mb-2 text-sm font-medium text-gray-700">적용 영역</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                {SCOPES.map(({ value, label }) => (
                  <FormCheckbox
                    key={value}
                    label={label}
                    checked={settings.scopes.includes(value)}
                    onChange={(checked) =>
                      change({
                        scopes: checked
                          ? [...settings.scopes, value]
                          : settings.scopes.filter((scope) => scope !== value),
                      })
                    }
                  />
                ))}
              </div>
              {fieldError("scopes") && <p className="mt-2 text-sm text-error-500">{fieldError("scopes")}</p>}
            </fieldset>
            <div className="space-y-4 border-t border-gray-100 pt-4">
              <div className="flex items-center gap-1.5">
                <FormCheckbox
                  label="공백·기호를 끼운 표현도 검사"
                  checked={settings.detect_variants}
                  disabled={saving}
                  onChange={(checked) => change({ detect_variants: checked })}
                />
                <HelpPopover label="변형 표현 검사 안내">
                  <div className="space-y-2">
                    <p>
                      ‘바보’를 등록하면 ‘바 보’, ‘바.보’, ‘바-보’처럼 글자 사이에 공백이나 기호를 넣은 표현도
                      차단합니다.
                    </p>
                    <p>
                      글자 사이의 공백·일부 기호를 최대 2개까지 검사하며, 초성이나 다른 글자로 바꾼 표현까지 자동으로
                      검사하지는 않습니다.
                    </p>
                    <p>선택한 차단 기준은 그대로 적용됩니다.</p>
                  </div>
                </HelpPopover>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Label htmlFor={`${id}-exceptions`} className="mb-0">
                    예외 표현
                  </Label>
                  <HelpPopover label="예외 표현 안내">
                    <div className="space-y-2">
                      <p>
                        금지어가 포함되어 있지만 허용할 표현입니다. ‘시발’을 금지어로 등록하고 ‘시발점’을 예외로 넣으면
                        ‘시발점’은 허용합니다.
                      </p>
                      <p>금지어를 포함하는 더 긴 표현을 입력하며, 여러 예외는 줄바꿈이나 쉼표로 구분합니다.</p>
                      <p>
                        해당 표현 안의 금지어만 제외합니다. 문장의 다른 금지어는 계속 검사하며, 예외의 변형까지 자동
                        허용하지는 않습니다.
                      </p>
                    </div>
                  </HelpPopover>
                </div>
                <FormTextArea
                  id={`${id}-exceptions`}
                  value={exceptions}
                  rows={3}
                  disabled={saving}
                  maxLength={2100}
                  placeholder="예외 표현 1, 예외 표현 2"
                  error={!!fieldError("exceptions")}
                  onChange={(value) => {
                    setExceptions(value);
                    setError(null);
                    setFields({});
                  }}
                />
                {fieldError("exceptions") && <p className="mt-2 text-sm text-error-500">{fieldError("exceptions")}</p>}
              </div>
            </div>
          </div>
        </ModalBody>
        <ModalFooter className="shrink-0">
          <Button variant="outline" disabled={saving} onClick={onClose}>
            취소
          </Button>
          <Button variant="brand" disabled={!canSave || saving || checking} onClick={() => void save()}>
            {saving ? "저장 중..." : row ? "저장" : "등록"}
          </Button>
        </ModalFooter>
      </ModalPanel>
    </Modal>
  );
}
