"use client";

import React from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  useGlobalAlert,
} from "@beaulab/ui-admin";
import { useNotificationInbox } from "@/hooks/notification/useNotificationInbox";
import { useNotificationSound } from "@/hooks/notification/useNotificationSound";
import { notificationApi } from "@/lib/notification/api";
import { isUrgentNotification, presentNotificationAttention } from "@/lib/notification/attention";
import { isActiveNotificationConversation, notificationHref } from "@/lib/notification/list";
import { isApiRequestCanceledError } from "@/lib/common/api";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";
import type { NotificationPreferences, StaffNotification } from "@/lib/notification/types";

type NotificationContextValue = ReturnType<typeof useNotificationInbox> & {
  staffId: string;
  preferences: NotificationPreferences | null;
  preferencesError: string | null;
  preferencesLoading: boolean;
  savingPreferences: boolean;
  reloadPreferences: () => void;
  savePreferences: (value: NotificationPreferences) => Promise<void>;
  prepareSound: () => void;
  busy: boolean;
  navigating: boolean;
  contentRevision: number;
  openNotification: (row: StaffNotification) => Promise<boolean>;
  requestReadAll: () => void;
};

const NotificationContext = React.createContext<NotificationContextValue | null>(null);

function getNotificationPermissionsKey() {
  return [...(getSession()?.auth?.permissions ?? [])].sort().join("|");
}

export function useStaffNotifications() {
  const context = React.useContext(NotificationContext);
  if (!context) throw new Error("직원 알림 제공자가 필요합니다.");
  return context;
}

export function NotificationPageContent({ children }: { children: React.ReactNode }) {
  const { contentRevision } = useStaffNotifications();
  return <React.Fragment key={contentRevision}>{children}</React.Fragment>;
}

export function NotificationProvider({ staffId, children }: { staffId: string; children: React.ReactNode }) {
  const router = useRouter();
  const permissionsKey = React.useSyncExternalStore(subscribeStaffSession, getNotificationPermissionsKey, () => "");
  const permissionsRef = React.useRef(permissionsKey);
  React.useLayoutEffect(() => {
    permissionsRef.current = permissionsKey;
  }, [permissionsKey]);
  const [navigating, startNavigation] = React.useTransition();
  const [contentRevision, setContentRevision] = React.useState(0);
  const pathname = usePathname();
  const { showAlert, dismissAlert } = useGlobalAlert();
  const [preferences, setPreferences] = React.useState<NotificationPreferences | null>(null);
  const [preferencesError, setPreferencesError] = React.useState<string | null>(null);
  const [preferencesLoading, setPreferencesLoading] = React.useState(true);
  const [preferencesRevision, setPreferencesRevision] = React.useState(0);
  const [savingPreferences, setSavingPreferences] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [readAllToken, setReadAllToken] = React.useState<string | null>(null);
  const busyRef = React.useRef(false);
  const savingRef = React.useRef(false);
  const alive = React.useRef(false);
  const preferencesRequest = React.useRef<AbortController | null>(null);
  const soundEnabled = React.useRef<boolean | null>(null);
  const { play, prepare } = useNotificationSound(preferences?.soundEnabled ?? false);
  const alertId = `staff-notification:${staffId}`;

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      dismissAlert(alertId);
    };
  }, [alertId, dismissAlert]);

  const onNew = React.useCallback(
    (rows: StaffNotification[]) => {
      const visible = rows.filter(
        (row) =>
          isUrgentNotification(row) && !(document.hasFocus() && isActiveNotificationConversation(row.href, pathname)),
      );
      if (!visible.length) return;
      void presentNotificationAttention(staffId, visible, (fresh, soundAllowed) => {
        if (!alive.current) return;
        const latest = fresh[0];
        showAlert({
          id: alertId,
          variant: "info",
          title: fresh.length === 1 ? latest.title : `새 상담 알림 ${fresh.length}개`,
          message: fresh.length === 1 ? latest.body : latest.title,
        });
        if (soundAllowed) play();
      });
    },
    [pathname, showAlert, alertId, play, staffId],
  );
  const inbox = useNotificationInbox(notificationApi, staffId, onNew);
  const refreshNotifications = inbox.refresh;
  const previousPermissions = React.useRef(permissionsKey);

  React.useEffect(() => {
    if (previousPermissions.current === permissionsKey) return;
    previousPermissions.current = permissionsKey;
    setReadAllToken(null);
    refreshNotifications();
  }, [permissionsKey, refreshNotifications]);

  React.useEffect(() => {
    const controller = new AbortController();
    preferencesRequest.current = controller;
    setPreferencesLoading(true);
    setPreferencesError(null);
    void notificationApi
      .getPreferences(controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        if (soundEnabled.current === null) {
          try {
            soundEnabled.current = window.localStorage.getItem(`staff:${staffId}:notification-sound`) === "true";
          } catch {
            soundEnabled.current = false;
          }
        }
        setPreferences({ ...value, soundEnabled: soundEnabled.current });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !isApiRequestCanceledError(error))
          setPreferencesError(error instanceof Error ? error.message : "알림 수신 설정을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPreferencesLoading(false);
      });
    return () => controller.abort();
  }, [staffId, preferencesRevision, permissionsKey]);

  React.useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key !== `staff:${staffId}:notification-sound`) return;
      soundEnabled.current = event.newValue === "true";
      setPreferences((current) => (current ? { ...current, soundEnabled: event.newValue === "true" } : current));
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [staffId]);

  async function savePreferences(value: NotificationPreferences) {
    if (savingRef.current) throw new Error("알림 수신 설정을 저장하고 있습니다.");
    savingRef.current = true;
    setSavingPreferences(true);
    preferencesRequest.current?.abort();
    setPreferencesLoading(false);
    try {
      const saved = await notificationApi.savePreferences(value);
      if (!alive.current) return;
      if (permissionsRef.current !== permissionsKey) {
        throw new Error("업무 권한이 변경되었습니다. 갱신된 알림 수신 설정을 확인해 주세요.");
      }
      soundEnabled.current = value.soundEnabled;
      setPreferences({ ...saved, soundEnabled: value.soundEnabled });
      setPreferencesError(null);
      try {
        window.localStorage.setItem(`staff:${staffId}:notification-sound`, String(value.soundEnabled));
      } catch {
        showAlert({
          variant: "warning",
          title: "소리 설정 저장 제한",
          message: "이 브라우저에 소리 설정을 저장하지 못했습니다. 현재 화면에서만 적용됩니다.",
        });
      }
      inbox.refreshInbox();
    } finally {
      savingRef.current = false;
      if (alive.current) setSavingPreferences(false);
    }
  }

  async function openNotification(row: StaffNotification) {
    if (busyRef.current || navigating) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      const href = notificationHref(row.href);
      if (href)
        startNavigation(() => {
          if (href === `${window.location.pathname}${window.location.search}`) {
            setContentRevision((value) => value + 1);
          } else router.push(href);
        });
      else {
        await notificationApi.markRead(row);
        inbox.refreshInbox();
        showAlert({ variant: "info", title: "알림 확인", message: "연결된 항목을 확인할 수 없습니다." });
      }
      return true;
    } catch (error) {
      if (alive.current) {
        showAlert({
          variant: "error",
          title: "알림 확인 실패",
          message: error instanceof Error ? error.message : "알림을 확인하지 못했습니다.",
        });
        inbox.refresh();
      }
      return false;
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  }

  async function markAllRead() {
    if (busyRef.current || !readAllToken) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await notificationApi.markAllRead(readAllToken);
      if (!alive.current) return;
      setReadAllToken(null);
      showAlert({ variant: "success", title: "모두 읽음", message: "알림을 읽음 처리했습니다." });
    } catch (error) {
      if (alive.current) {
        setReadAllToken(null);
        showAlert({
          variant: "error",
          title: "모두 읽음 실패",
          message: error instanceof Error ? error.message : "읽음 처리하지 못했습니다.",
        });
        inbox.refresh();
      }
    } finally {
      busyRef.current = false;
      if (alive.current) {
        setBusy(false);
        inbox.refreshInbox();
      }
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        ...inbox,
        staffId,
        preferences,
        preferencesError,
        preferencesLoading,
        savingPreferences,
        reloadPreferences: () => {
          if (savingRef.current) return;
          setPreferencesLoading(true);
          setPreferencesError(null);
          setPreferencesRevision((value) => value + 1);
        },
        savePreferences,
        prepareSound: prepare,
        busy: busy || navigating,
        navigating,
        contentRevision,
        openNotification,
        requestReadAll: () => {
          if (!busyRef.current && !inbox.error && inbox.inbox?.unreadCount && inbox.inbox.readAllToken)
            setReadAllToken(inbox.inbox.readAllToken);
        },
      }}
    >
      {children}
      {readAllToken &&
        createPortal(
          <Modal
            isOpen
            onClose={() => {
              if (!busyRef.current) setReadAllToken(null);
            }}
            className="max-w-md"
          >
            <ModalPanel>
              <ModalHeader>
                <ModalTitle>모두 읽음 처리</ModalTitle>
              </ModalHeader>
              <ModalBody>
                <p className="text-sm text-gray-700">
                  검색 조건과 관계없이 현재 받은 알림을 모두 읽음 처리하시겠습니까?
                </p>
              </ModalBody>
              <ModalFooter>
                <Button variant="outline" disabled={busy} onClick={() => setReadAllToken(null)}>
                  취소
                </Button>
                <Button variant="brand" disabled={busy} onClick={() => void markAllRead()}>
                  {busy ? "처리 중" : "모두 읽음"}
                </Button>
              </ModalFooter>
            </ModalPanel>
          </Modal>,
          document.body,
        )}
    </NotificationContext.Provider>
  );
}
