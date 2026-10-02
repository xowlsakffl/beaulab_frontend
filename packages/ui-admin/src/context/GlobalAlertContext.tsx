"use client";

import type { ReactNode } from "react";
import React from "react";
import Alert from "../components/ui/alert/Alert";

export type GlobalAlertVariant = "success" | "error" | "warning" | "info";

export type GlobalAlertInput = {
  id?: string;
  variant: GlobalAlertVariant;
  title: string;
  message: string;
  durationMs?: number;
};

type GlobalAlertItem = GlobalAlertInput & {
  id: string;
};

type GlobalAlertContextValue = {
  showAlert: (input: GlobalAlertInput) => string;
  dismissAlert: (id: string) => void;
  clearAlerts: () => void;
};

const GlobalAlertContext = React.createContext<GlobalAlertContextValue | undefined>(undefined);
const DEFAULT_ALERT_DURATION_MS = 5000;
const ALERT_ACCENT = {
  success: "border-l-success-500",
  error: "border-l-error-500",
  warning: "border-l-warning-500",
  info: "border-l-blue-light-500",
};

function createAlertId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useGlobalAlert() {
  const context = React.useContext(GlobalAlertContext);

  if (!context) {
    throw new Error("useGlobalAlert must be used within a GlobalAlertProvider");
  }

  return context;
}

export function GlobalAlertProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = React.useState<GlobalAlertItem[]>([]);
  const dismissTimerIdsRef = React.useRef(new Map<string, number>());

  const clearDismissTimer = React.useCallback((id: string) => {
    const timerId = dismissTimerIdsRef.current.get(id);

    if (timerId === undefined) return;

    window.clearTimeout(timerId);
    dismissTimerIdsRef.current.delete(id);
  }, []);

  const dismissAlert = React.useCallback(
    (id: string) => {
      clearDismissTimer(id);
      setAlerts((prev) => prev.filter((alert) => alert.id !== id));
    },
    [clearDismissTimer],
  );

  const clearAlerts = React.useCallback(() => {
    dismissTimerIdsRef.current.forEach((timerId) => window.clearTimeout(timerId));
    dismissTimerIdsRef.current.clear();
    setAlerts([]);
  }, []);

  const showAlert = React.useCallback(
    (input: GlobalAlertInput) => {
      const nextId = input.id ?? createAlertId();
      const durationMs = input.durationMs ?? DEFAULT_ALERT_DURATION_MS;

      setAlerts((prev) => {
        const nextAlert: GlobalAlertItem = {
          ...input,
          id: nextId,
        };

        return [...prev.filter((alert) => alert.id !== nextId), nextAlert];
      });

      clearDismissTimer(nextId);

      if (durationMs > 0) {
        const timerId = window.setTimeout(() => {
          dismissAlert(nextId);
        }, durationMs);

        dismissTimerIdsRef.current.set(nextId, timerId);
      }

      return nextId;
    },
    [clearDismissTimer, dismissAlert],
  );

  React.useEffect(() => {
    const timers = dismissTimerIdsRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const value = React.useMemo<GlobalAlertContextValue>(
    () => ({
      showAlert,
      dismissAlert,
      clearAlerts,
    }),
    [clearAlerts, dismissAlert, showAlert],
  );

  return (
    <GlobalAlertContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[140] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm flex-col gap-3 overflow-y-auto sm:right-6 sm:bottom-6"
      >
        {alerts.map((alert) => (
          <div key={alert.id} className="pointer-events-auto w-full">
            <Alert
              variant={alert.variant}
              title={alert.title}
              message={alert.message}
              onDismiss={() => dismissAlert(alert.id)}
              className={`rounded-lg border border-l-4 border-gray-200 bg-white p-4 shadow-lg shadow-black/10 [&_h4]:break-words [&_p]:break-words ${ALERT_ACCENT[alert.variant]}`}
            />
          </div>
        ))}
      </div>
    </GlobalAlertContext.Provider>
  );
}
