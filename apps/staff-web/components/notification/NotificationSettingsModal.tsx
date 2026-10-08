"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  RefreshCw,
  Spinner,
  Switch,
} from "@beaulab/ui-admin";
import type { NotificationPreferences } from "@/lib/notification/types";
import { useStaffNotifications } from "./NotificationProvider";

export function NotificationSettingsModal({ onClose }: { onClose: () => void }) {
  const { preferences, preferencesLoading, preferencesError, savingPreferences, reloadPreferences } =
    useStaffNotifications();
  return createPortal(
    <Modal
      isOpen
      onClose={() => {
        if (!savingPreferences) onClose();
      }}
      className="max-w-lg"
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>알림 수신 설정</ModalTitle>
        </ModalHeader>
        <ModalBody>
          {preferencesLoading ? (
            <div className="flex justify-center py-8">
              <Spinner label="수신 설정 불러오는 중" />
            </div>
          ) : preferencesError ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-error-500">
                {preferencesError}
              </p>
              <Button variant="outline" onClick={reloadPreferences}>
                <RefreshCw />
                다시 불러오기
              </Button>
            </div>
          ) : preferences ? (
            <PreferencesForm initial={preferences} onClose={onClose} />
          ) : null}
        </ModalBody>
      </ModalPanel>
    </Modal>,
    document.body,
  );
}

function PreferencesForm({ initial, onClose }: { initial: NotificationPreferences; onClose: () => void }) {
  const [draft, setDraft] = React.useState(initial);
  const [error, setError] = React.useState<string | null>(null);
  const { savingPreferences, savePreferences, prepareSound } = useStaffNotifications();
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await savePreferences(draft);
      if (mounted.current) onClose();
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : "수신 설정을 저장하지 못했습니다.");
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <div className="max-h-[55dvh] overflow-y-auto">
        <h3 className="border-b border-gray-200 pb-3 text-sm font-semibold text-gray-800">알림 유형</h3>
        <div className="divide-y divide-gray-100">
          {draft.types.map((item) => (
            <div key={item.type} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0 text-sm break-words text-gray-700">{item.label}</span>
              <Switch
                ariaLabel={`${item.label} 알림 수신`}
                checked={item.inApp}
                disabled={savingPreferences}
                onChange={(inApp) =>
                  setDraft((current) => ({
                    ...current,
                    types: current.types.map((type) => (type.type === item.type ? { ...type, inApp } : type)),
                  }))
                }
              />
            </div>
          ))}
          {!draft.types.length && <p className="py-4 text-sm text-gray-500">설정할 수 있는 알림 유형이 없습니다.</p>}
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-gray-200 py-4">
          <span className="text-sm font-semibold text-gray-800">
            알림 소리 <span className="text-xs font-normal text-gray-500">이 브라우저</span>
          </span>
          <Switch
            ariaLabel="알림 소리"
            checked={draft.soundEnabled}
            disabled={savingPreferences}
            onChange={(soundEnabled) => {
              if (soundEnabled) prepareSound();
              setDraft((current) => ({ ...current, soundEnabled }));
            }}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-error-500">
          {error}
        </p>
      )}
      <ModalFooter>
        <Button type="button" variant="outline" disabled={savingPreferences} onClick={onClose}>
          취소
        </Button>
        <Button type="submit" variant="brand" disabled={savingPreferences}>
          {savingPreferences ? "저장 중" : "저장"}
        </Button>
      </ModalFooter>
    </form>
  );
}
