import type { HospitalChatbotConsultation, HospitalChatbotConsultationStatus } from "./types";

/** 실시간 구독은 Phase 4에서 붙인다. 그때까지는 상담이 열려 있는 동안만 짧게 폴링한다. */
export const CONSULTATION_POLL_INTERVAL_MS = 10_000;

/** PRD D-17. 백엔드 검증과 같은 값이어야 한다. */
export const MAX_MESSAGE_LENGTH = 2000;

/**
 * 재시도 중복을 막는 키. 암호학적 강도는 필요 없다.
 *
 * crypto.randomUUID는 secure context에서만 존재한다. LAN 주소로 열면 없으므로
 * 폴백이 필요하다. 상담원 화면도 같은 키가 필요해 함께 내보낸다.
 */
export function randomClientMessageId(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();

  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 종료 안내 문구를 고른다.
 *
 * 활성 상담 조회는 끝난 상담을 돌려주지 않으므로 사유를 모를 때가 많다.
 * 그때는 직전 상태로 가장 그럴듯한 안내를 고르고, 단정적인 표현은 피한다.
 */
export function closedNotice(
  previousStatus: HospitalChatbotConsultationStatus | null,
  consultation: HospitalChatbotConsultation | null,
): string {
  switch (consultation?.close_reason) {
    case "AGENT_COMPLETED":
      return "상담이 종료되었습니다. 이용해 주셔서 감사합니다.";
    case "USER_CANCELED":
      return "상담 요청을 취소했습니다.";
    case "WAITING_TIMEOUT":
      return "대기 시간이 초과되어 상담 요청이 취소되었습니다. 다시 요청해 주세요.";
    default:
      break;
  }

  return previousStatus === "WAITING"
    ? "상담 요청이 종료되었습니다. 다시 요청해 주세요."
    : "상담이 종료되었습니다. 이용해 주셔서 감사합니다.";
}

/** 말풍선 옆에 붙는 시:분. 파싱할 수 없으면 비운다. */
export function formatMessageTime(value: string | null): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit" }).format(parsed);
}

export function isActiveConsultation(consultation: HospitalChatbotConsultation): boolean {
  return consultation.status === "WAITING" || consultation.status === "CONNECTED";
}

/** ISO 문자열부터 지금까지 지난 초. 파싱할 수 없으면 null. */
export function elapsedSeconds(since: string | null, now: number = Date.now()): number | null {
  if (!since) return null;
  const parsed = Date.parse(since);
  if (Number.isNaN(parsed)) return null;

  return Math.max(0, Math.floor((now - parsed) / 1000));
}

/** 초를 "3분 12초" 형태로 바꾼다. 한 시간을 넘기면 분 단위까지만 보여준다. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  if (hours > 0) return `${hours}시간 ${minutes}분`;
  if (minutes > 0) return `${minutes}분 ${total % 60}초`;
  return `${total}초`;
}
