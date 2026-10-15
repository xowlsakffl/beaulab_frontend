"use client";

import React from "react";
import { HospitalChatbotQnaParentPicker } from "./HospitalChatbotQnaParentPicker";
import {
  Button,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Select,
  FormTextArea,
} from "@beaulab/ui-admin";

import {
  HOSPITAL_CHATBOT_QNA_STATUSES,
  type HospitalChatbotQnaTreeItem,
  type HospitalChatbotQnaForm,
} from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaModalProps = {
  parentOptions: HospitalChatbotQnaTreeItem[];
  treeError: string | null;
  treeLoading: boolean;
  onReloadTree: () => void;
  isOpen: boolean;
  mode: "create" | "edit";
  readOnly: boolean;
  form: HospitalChatbotQnaForm;
  submitting: boolean;
  error: string | null;
  onChange: (next: HospitalChatbotQnaForm) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function HospitalChatbotQnaModal({
  parentOptions,
  treeError,
  treeLoading,
  onReloadTree,
  isOpen,
  mode,
  readOnly,
  form,
  submitting,
  error,
  onChange,
  onClose,
  onSubmit,
}: HospitalChatbotQnaModalProps) {
  const busy = submitting;

  return (
    <>
      <Modal isOpen={isOpen} onClose={busy ? () => undefined : onClose} className="mx-4 w-full max-w-2xl">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>{mode === "create" ? "Q&A 등록" : readOnly ? "Q&A 상세" : "Q&A 수정"}</ModalTitle>
          </ModalHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!readOnly) onSubmit();
            }}
          >
            <ModalBody>
              <fieldset disabled={busy || readOnly} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                  <div>
                    <Label htmlFor="qna-parent">상위 항목</Label>
                    <HospitalChatbotQnaParentPicker
                      value={form.parentId}
                      disabled={readOnly || busy || treeLoading || !!treeError}
                      items={parentOptions}
                      onChange={(parentId) => onChange({ ...form, parentId })}
                    />
                    {treeError ? (
                      <p role="alert" className="mt-2 text-xs text-error-600">
                        {treeError}{" "}
                        <button type="button" className="underline" onClick={onReloadTree}>
                          다시 시도
                        </button>
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <Label htmlFor="qna-status">노출 상태</Label>
                    <Select
                      id="qna-status"
                      disabled={readOnly || busy}
                      value={form.status}
                      options={[...HOSPITAL_CHATBOT_QNA_STATUSES]}
                      showPlaceholderOption={false}
                      onChange={(value) => onChange({ ...form, status: value as HospitalChatbotQnaForm["status"] })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="qna-question">질문 / 버튼명</Label>
                  <InputField
                    id="qna-question"
                    value={form.question}
                    maxLength={255}
                    placeholder="병의원 관리자가 선택할 질문을 입력해 주세요."
                    onChange={(event) => onChange({ ...form, question: event.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="qna-answer">답변 (선택)</Label>
                  <FormTextArea
                    id="qna-answer"
                    rows={8}
                    value={form.answer}
                    maxLength={10_000}
                    placeholder="일반 텍스트로 답변을 입력해 주세요."
                    onChange={(value) => onChange({ ...form, answer: value })}
                  />
                  <p className="mt-1.5 text-right text-xs text-gray-400">
                    {form.answer.length.toLocaleString()} / 10,000
                  </p>
                </div>

                {error ? (
                  <p role="alert" className="text-xs leading-5 text-error-500">
                    {error}
                  </p>
                ) : null}
              </fieldset>
            </ModalBody>

            <ModalFooter>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="filter" onClick={onClose} disabled={busy}>
                  {readOnly ? "닫기" : "취소"}
                </Button>
                {!readOnly && (
                  <Button type="submit" variant="brand" size="filter" disabled={busy || treeLoading || !!treeError}>
                    {submitting ? "저장 중..." : "저장"}
                  </Button>
                )}
              </div>
            </ModalFooter>
          </form>
        </ModalPanel>
      </Modal>
    </>
  );
}
