"use client";

import React from "react";
import {
  Button,
  FormTextArea,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { analyzeWords, createWords, mutateWords, nicknameError } from "@/lib/nickname/api";
import { wordLabels, type WordAnalysis, type WordRow, type WordType } from "@/lib/nickname/types";

type Props = { type: WordType; row: WordRow | null; onClose: () => void; onSaved: () => void };

export function NicknameWordModal({ type, row, onClose, onSaved }: Props) {
  const [text, setText] = React.useState(row?.word ?? "");
  const [analysis, setAnalysis] = React.useState<{ text: string; data: WordAnalysis } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const { showAlert } = useGlobalAlert();
  const inputId = React.useId();

  React.useEffect(() => {
    if (row || !text.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setChecking(true);
      analyzeWords(type, text, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setAnalysis({ text, data });
        })
        .catch((reason) => {
          if (!controller.signal.aborted) setError(nicknameError(reason));
        })
        .finally(() => {
          if (!controller.signal.aborted) setChecking(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [type, text, row]);

  const current = analysis?.text === text ? analysis.data : null;
  const canSave =
    text.trim() && (row ? text.trim() !== row.word : current && current.new_count > 0 && !current.invalid_count);
  const changeText = (value: string) => {
    setText(value);
    setError(null);
    setAnalysis(null);
    setChecking(false);
  };

  async function save() {
    if (!canSave || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      let message: string;
      if (row) {
        await mutateWords({
          type,
          operation: "edit",
          items: [{ id: row.id, lock_version: row.lock_version }],
          word: text,
        });
        message = "단어를 수정했습니다.";
      } else {
        const result = await createWords(type, text);
        message = `${result.created}개 단어를 등록했습니다.${result.skipped ? ` 중복 ${result.skipped}개는 제외했습니다.` : ""}`;
      }
      onSaved();
      onClose();
      showAlert({ variant: "success", title: row ? "단어 수정 완료" : "단어 등록 완료", message });
    } catch (reason) {
      setError(nicknameError(reason));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      className="max-w-lg"
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>
            {wordLabels[type]} {row ? "수정" : "추가"}
          </ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Label htmlFor={inputId}>단어</Label>
          {row ? (
            <InputField
              id={inputId}
              value={text}
              onChange={(event) => changeText(event.target.value)}
              maxLength={20}
              disabled={saving}
              error={!!error}
              autoFocus
            />
          ) : (
            <FormTextArea
              id={inputId}
              value={text}
              onChange={changeText}
              rows={5}
              maxLength={10000}
              disabled={saving}
              error={!!error}
              placeholder={type === "ADJECTIVE" ? "빛나는, 따뜻한, 맑은" : "하늘, 봄, 햇살"}
              autoFocus
            />
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-error-500">
              {error}
            </p>
          )}
          {!row && (
            <div aria-live="polite" className="mt-4 min-h-6 text-xs text-gray-500">
              {checking ? (
                "단어 확인 중..."
              ) : current ? (
                <>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span className="font-medium text-brand-500">등록 가능 {current.new_count}개</span>
                    <span>중복 제외 {current.duplicate_count}개</span>
                    <span className={current.invalid_count ? "text-error-500" : ""}>
                      입력 오류 {current.invalid_count}개
                    </span>
                  </div>
                  <ul className="mt-3 flex max-h-44 flex-wrap content-start gap-2 overflow-y-auto">
                    {current.items.map((item, index) => (
                      <li
                        key={`${index}-${item.word}`}
                        title={item.error ?? (item.state === "DUPLICATE" ? "중복 제외" : "등록 가능")}
                        className={`max-w-full rounded px-2 py-1 break-all ${item.state === "INVALID" ? "bg-error-50 text-error-600" : item.state === "DUPLICATE" ? "bg-gray-100 text-gray-400" : "bg-brand-50 text-brand-600"}`}
                      >
                        {item.word}
                        {item.state === "INVALID" && <span className="ml-1">: {item.error}</span>}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          )}
        </ModalBody>
        <ModalFooter>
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
