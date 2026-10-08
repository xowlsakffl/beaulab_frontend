"use client";

import React from "react";
import {
  Button,
  Check,
  FormTextArea,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Select,
} from "@beaulab/ui-admin";
import { checkSentence, errorMessage } from "@/lib/harmful-word/api";
import { SCOPES, type CheckResult, type Scope } from "@/lib/harmful-word/types";

export function HarmfulWordCheckModal({ onClose }: { onClose: () => void }) {
  const [scope, setScope] = React.useState<Scope>("REVIEW");
  const [text, setText] = React.useState("");
  const [result, setResult] = React.useState<CheckResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const request = React.useRef<AbortController | null>(null);
  const id = React.useId();
  React.useEffect(() => () => request.current?.abort(), []);
  const reset = () => {
    request.current?.abort();
    setBusy(false);
    setResult(null);
    setError(null);
  };
  async function check() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const value = await checkSentence(scope, text, controller.signal);
      if (!controller.signal.aborted) setResult(value);
    } catch (reason) {
      if (!controller.signal.aborted) setError(errorMessage(reason));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <Modal isOpen onClose={onClose} className="max-w-xl">
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>문장 검사</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <div className="space-y-5">
            <div>
              <Label htmlFor={`${id}-scope`}>적용 영역</Label>
              <Select
                id={`${id}-scope`}
                value={scope}
                options={[...SCOPES]}
                showPlaceholderOption={false}
                onChange={(value) => {
                  reset();
                  setScope(value as Scope);
                }}
              />
            </div>
            <div>
              <Label htmlFor={`${id}-text`}>검사할 문장</Label>
              <FormTextArea
                id={`${id}-text`}
                value={text}
                rows={6}
                maxLength={20000}
                autoFocus
                onChange={(value) => {
                  reset();
                  setText(value);
                }}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-error-500">
                {error}
              </p>
            )}
            <div aria-live="polite">
              {result && (
                <>
                  <p className={`text-sm font-medium ${result.allowed ? "text-gray-700" : "text-error-500"}`}>
                    {!result.active_rule_count
                      ? "이 영역에 사용 중인 금지어가 없습니다."
                      : result.allowed
                        ? "금지어가 발견되지 않았습니다."
                        : "사용할 수 없는 표현이 포함되어 있습니다."}
                  </p>
                  {!!result.matches.length && (
                    <ul className="mt-3 max-h-48 divide-y divide-gray-100 overflow-y-auto border-y border-gray-200">
                      {result.matches.map((match, index) => (
                        <li key={`${match.rule_id}-${index}`} className="grid grid-cols-2 gap-4 py-2 text-sm">
                          <span className="break-all text-gray-700">{match.word}</span>
                          <span className="break-all text-error-500">{match.expression}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={onClose}>
            닫기
          </Button>
          <Button variant="brand" disabled={busy || !text.trim()} onClick={() => void check()}>
            <Check className="size-4" />
            {busy ? "검사 중..." : "검사"}
          </Button>
        </ModalFooter>
      </ModalPanel>
    </Modal>
  );
}
