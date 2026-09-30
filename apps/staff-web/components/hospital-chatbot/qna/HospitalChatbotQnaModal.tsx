"use client";

import React from "react";
import {
  Button,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Select,
  FormTextArea,
} from "@beaulab/ui-admin";

import {
  HOSPITAL_CHATBOT_QNA_STATUSES,
  type HospitalChatbotQnaFolderOption,
  type HospitalChatbotQnaForm,
} from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaModalProps = {
  folderOptions: HospitalChatbotQnaFolderOption[];
  isOpen: boolean;
  mode: "create" | "edit";
  form: HospitalChatbotQnaForm;
  submitting: boolean;
  deleting: boolean;
  error: string | null;
  onChange: (next: HospitalChatbotQnaForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  onDelete: () => void;
};

export function HospitalChatbotQnaModal({
  folderOptions,
  isOpen,
  mode,
  form,
  submitting,
  deleting,
  error,
  onChange,
  onClose,
  onSubmit,
  onDelete,
}: HospitalChatbotQnaModalProps) {
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const busy = submitting || deleting;

  React.useEffect(() => {
    if (isOpen) setConfirmingDelete(false);
  }, [isOpen]);

  return (
    <>
      <Modal isOpen={isOpen} onClose={busy ? () => undefined : onClose} className="mx-4 w-full max-w-2xl">
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>{mode === "create" ? "Q&A 등록" : "Q&A 수정"}</ModalTitle>
            <ModalDescription>저장한 내용은 모든 병원의 챗봇에 공통으로 적용됩니다.</ModalDescription>
          </ModalHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <ModalBody>
              <div className="grid gap-4 sm:grid-cols-[1fr_160px_140px]">
                <div>
                  <Label htmlFor="qna-folder">폴더</Label>
                  <select
                    id="qna-folder"
                    className="h-11 w-full rounded-lg border border-gray-300 px-3 text-sm"
                    value={form.folderId ?? ""}
                    onChange={(event) =>
                      onChange({ ...form, folderId: event.target.value === "" ? null : Number(event.target.value) })
                    }
                  >
                    <option value="">폴더를 선택하세요</option>
                    {folderOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="qna-status">노출 상태</Label>
                  <Select
                    id="qna-status"
                    value={form.status}
                    options={[...HOSPITAL_CHATBOT_QNA_STATUSES]}
                    showPlaceholderOption={false}
                    onChange={(value) => onChange({ ...form, status: value as HospitalChatbotQnaForm["status"] })}
                  />
                </div>
                <div>
                  <Label htmlFor="qna-sort-order">노출 순서</Label>
                  <InputField
                    id="qna-sort-order"
                    type="number"
                    min={0}
                    step={1}
                    value={form.sortOrder}
                    onChange={(event) => onChange({ ...form, sortOrder: event.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="qna-question">질문</Label>
                <InputField
                  id="qna-question"
                  value={form.question}
                  maxLength={255}
                  placeholder="병원 관리자가 선택할 질문을 입력해 주세요."
                  onChange={(event) => onChange({ ...form, question: event.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="qna-answer">답변</Label>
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
                <p role="alert" className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">
                  {error}
                </p>
              ) : null}
            </ModalBody>

            <ModalFooter className={mode === "edit" ? "justify-between" : undefined}>
              {mode === "edit" ? (
                <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)} disabled={busy}>
                  삭제
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                  취소
                </Button>
                <Button type="submit" variant="brand" disabled={busy}>
                  {submitting ? "저장 중..." : "저장"}
                </Button>
              </div>
            </ModalFooter>
          </form>
        </ModalPanel>
      </Modal>

      <Modal
        isOpen={isOpen && confirmingDelete}
        onClose={deleting ? () => undefined : () => setConfirmingDelete(false)}
        className="mx-4 w-full max-w-md"
      >
        <ModalPanel>
          <ModalHeader>
            <ModalTitle>Q&A를 삭제할까요?</ModalTitle>
            <ModalDescription>삭제하면 병원 챗봇 질문 목록에서 즉시 제외됩니다.</ModalDescription>
          </ModalHeader>
          <ModalFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
              취소
            </Button>
            <Button type="button" variant="destructive" onClick={onDelete} disabled={deleting}>
              {deleting ? "삭제 중..." : "삭제"}
            </Button>
          </ModalFooter>
        </ModalPanel>
      </Modal>
    </>
  );
}
