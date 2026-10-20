"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, SpinnerBlock } from "@beaulab/ui-admin";
import { monitorWebSession } from "@beaulab/api-client/web";
import type { HospitalSession } from "@beaulab/types";
import { HospitalSessionContext } from "@/hooks/common/useHospitalSession";
import { hospitalSession } from "@/lib/common/session";
import { hospitalApi } from "@/lib/common/api";

export function HospitalSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const signingOut = useRef(false);
  const [session, setSession] = useState<HospitalSession | null>(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState(0);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    const refresh = () => {
      void hospitalSession
        .ensure(true)
        .then((value) => {
          if (!active) return;
          if (!value) {
            setSession(null);
            router.replace("/login");
          } else {
            setError("");
            setSession((previous) => (JSON.stringify(previous) === JSON.stringify(value) ? previous : value));
          }
        })
        .catch(() => {
          if (active) setError("로그인 정보를 확인하지 못했습니다.");
        });
    };
    refresh();
    const refreshVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = window.setInterval(refreshVisible, 60_000);
    window.addEventListener("focus", refreshVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
    };
  }, [router, pathname, attempt]);

  useEffect(() => {
    if (!session) return;
    return monitorWebSession(hospitalApi, "hospital", {
      onExpired: () => {
        setSession(null);
        window.location.replace("/login");
      },
      onChanged: () => window.location.reload(),
      onWarning: setWarning,
    });
  }, [session]);

  const logout = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    setIsLoggingOut(true);
    setError("");
    try {
      await hospitalSession.logout();
      setSession(null);
      router.replace("/login");
    } catch {
      setError("로그아웃하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      signingOut.current = false;
      setIsLoggingOut(false);
    }
  }, [router]);

  const value = useMemo(
    () => (session ? { session, warning, error, isLoggingOut, logout } : null),
    [session, warning, error, isLoggingOut, logout],
  );

  if (!value)
    return error ? (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8">
        <p className="text-sm text-error-500">{error}</p>
        <Button type="button" size="sm" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          다시 시도
        </Button>
      </div>
    ) : (
      <SpinnerBlock className="min-h-dvh" label="로그인 확인 중" />
    );

  return <HospitalSessionContext.Provider value={value}>{children}</HospitalSessionContext.Provider>;
}
