"use client";

import React from "react";

export function useNotificationSound(enabled: boolean) {
  const context = React.useRef<AudioContext | null>(null);
  const prepare = React.useCallback(() => {
    if (typeof window.AudioContext !== "function") return;
    try {
      context.current ??= new AudioContext();
      if (context.current.state === "suspended") void context.current.resume().catch(() => undefined);
    } catch {
      // 소리 사용이 차단된 브라우저에서도 알림 조회와 읽음 처리는 유지한다.
    }
  }, []);

  React.useEffect(() => {
    if (!enabled) return;
    const activate = (event: Event) => {
      if (event.isTrusted) prepare();
    };
    document.addEventListener("pointerdown", activate);
    document.addEventListener("keydown", activate);
    return () => {
      document.removeEventListener("pointerdown", activate);
      document.removeEventListener("keydown", activate);
    };
  }, [enabled, prepare]);

  React.useEffect(
    () => () => {
      void context.current?.close().catch(() => undefined);
      context.current = null;
    },
    [],
  );

  const play = React.useCallback(() => {
    const audio = context.current;
    if (!enabled || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.frequency.setValueAtTime(740, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }, [enabled]);

  return { play, prepare };
}
