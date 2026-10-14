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
  SpinnerBlock,
  Switch,
} from "@beaulab/ui-admin";
import { useStaffNotifications } from "./NotificationProvider";

export function NotificationSettingsModal({ onClose }: { onClose: () => void }) {
  const { savingPreferences } = useStaffNotifications();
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
        <PreferencesForm onClose={onClose} />
      </ModalPanel>
    </Modal>,
    document.body,
  );
}

function PreferencesForm({ onClose }: { onClose: () => void }) {
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const [soundOverride, setSoundOverride] = React.useState<boolean | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const {
    preferences,
    preferencesLoading,
    preferencesError,
    savingPreferences,
    reloadPreferences,
    savePreferences,
    prepareSound,
  } = useStaffNotifications();
  // 서버가 허용한 최신 유형에만 작성 중인 값을 적용해 재조회 시에도 폼을 유지한다.
  const draft = {
    types: (preferences?.types ?? []).map((item) => ({ ...item, inApp: overrides[item.type] ?? item.inApp })),
    soundEnabled: soundOverride ?? preferences?.soundEnabled ?? false,
  };
  const disabled = savingPreferences || preferencesLoading || !!preferencesError || !preferences;
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (disabled) return;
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
      <ModalBody>
        <div className="relative" aria-busy={preferencesLoading}>
          <div className="h-[55dvh] overflow-y-auto overscroll-contain pr-4 [scrollbar-gutter:stable]">
            {preferences && (
              <>
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <h3 className="text-sm font-semibold text-gray-800">알림 유형</h3>
                  {preferencesLoading && <SpinnerBlock spinnerClassName="size-4" label="수신 설정 갱신 중" />}
                </div>
                <div className="divide-y divide-gray-100">
                  {draft.types.map((item) => (
                    <div key={item.type} className="flex items-center justify-between gap-4 py-3">
                      <span className="min-w-0 text-sm break-words text-gray-700">{item.label}</span>
                      <Switch
                        ariaLabel={`${item.label} 알림 수신`}
                        checked={item.inApp}
                        disabled={savingPreferences || !!preferencesError}
                        onChange={(inApp) => setOverrides((current) => ({ ...current, [item.type]: inApp }))}
                      />
                    </div>
                  ))}
                  {!draft.types.length && (
                    <p className="py-4 text-sm text-gray-500">설정할 수 있는 알림 유형이 없습니다.</p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-4 border-t border-gray-200 py-4">
                  <span className="text-sm font-semibold text-gray-800">
                    알림 소리 <span className="text-xs font-normal text-gray-500">이 브라우저</span>
                  </span>
                  <Switch
                    ariaLabel="알림 소리"
                    checked={draft.soundEnabled}
                    disabled={savingPreferences || !!preferencesError}
                    onChange={(soundEnabled) => {
                      if (soundEnabled) prepareSound();
                      setSoundOverride(soundEnabled);
                    }}
                  />
                </div>
              </>
            )}
          </div>
          {preferencesLoading && !preferences && (
            <SpinnerBlock className="absolute inset-0 bg-white/75" label="수신 설정 불러오는 중" />
          )}
          {preferencesError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/95 px-4">
              <p role="alert" className="text-center text-sm text-error-500">
                {preferencesError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={reloadPreferences}>
                <RefreshCw className="size-4" />
                다시 불러오기
              </Button>
            </div>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-error-500">
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="outline" size="sm" disabled={savingPreferences} onClick={onClose}>
          취소
        </Button>
        <Button type="submit" variant="brand" size="sm" disabled={disabled}>
          {savingPreferences ? "저장 중" : "저장"}
        </Button>
      </ModalFooter>
    </form>
  );
}
