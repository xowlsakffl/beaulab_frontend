"use client";
import React from "react";
import { realtime } from "@/lib/common/realtime";
import { watchSubscription } from "@/lib/hospital-chatbot/realtime-subscription";

type Member = { id: string | number; actor: string };
type Entry = { value: boolean | null; listeners: Set<() => void>; dispose: () => void };
const entries = new Map<number, Entry>();

function subscribe(hospitalId: number, listener: () => void) {
  let entry = entries.get(hospitalId);
  if (!entry) {
    const echo = realtime();
    if (!echo) return () => {};
    const members = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const name = `hospital-chatbot.presence.${hospitalId}`;
    const current: Entry = { value: null, listeners: new Set(), dispose: () => {} };
    const publish = (value: boolean | null) => {
      if (!active) return;
      current.value = value;
      current.listeners.forEach((notify) => notify());
    };
    const update = () => {
      clearTimeout(timer);
      if (members.size) publish(true);
      else timer = setTimeout(() => publish(false), current.value === true ? 8000 : 0);
    };
    const channel = echo
      .join(name)
      .here((all: Member[]) => {
        members.clear();
        all.filter((m) => m.actor === "hospital").forEach((m) => members.add(String(m.id)));
        update();
      })
      .joining((member: Member) => {
        if (member.actor === "hospital") {
          members.add(String(member.id));
          update();
        }
      })
      .leaving((member: Member) => {
        members.delete(String(member.id));
        update();
      });
    const stop = watchSubscription(echo.connector.pusher.connection, channel, (ready) => {
      if (!ready) {
        clearTimeout(timer);
        members.clear();
        publish(null);
      }
    });
    current.dispose = () => {
      active = false;
      clearTimeout(timer);
      stop();
      echo.leave(name);
    };
    entry = current;
    entries.set(hospitalId, entry);
  }
  entry.listeners.add(listener);
  return () => {
    entry.listeners.delete(listener);
    if (!entry.listeners.size) {
      entry.dispose();
      entries.delete(hospitalId);
    }
  };
}

export function useHospitalChatbotPresence(hospitalId: number | undefined, visible: boolean) {
  const listen = React.useCallback(
    (notify: () => void) => (hospitalId && visible ? subscribe(hospitalId, notify) : () => {}),
    [hospitalId, visible],
  );
  const snapshot = React.useCallback(
    () => (hospitalId && visible ? (entries.get(hospitalId)?.value ?? null) : null),
    [hospitalId, visible],
  );
  return React.useSyncExternalStore(listen, snapshot, () => null);
}
