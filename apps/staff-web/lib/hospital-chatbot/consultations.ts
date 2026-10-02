import { resolveMediaAssetUrl } from "@/lib/common/media";
export const HOSPITAL_CHATBOT_CONSULTATION_STATUSES = [
  { value: "WAITING", label: "대기", color: "warning" },
  { value: "CONNECTED", label: "상담 중", color: "success" },
  { value: "ENDED", label: "종료", color: "gray" },
  { value: "CANCELED", label: "취소", color: "gray" },
] as const;

export type HospitalChatbotConsultationStatus = (typeof HOSPITAL_CHATBOT_CONSULTATION_STATUSES)[number]["value"];

/** 대기 목록에서 기본으로 보여주는 상태. 기록 조회는 별도 화면이다. */
export const ACTIVE_CONSULTATION_STATUSES: HospitalChatbotConsultationStatus[] = ["WAITING", "CONNECTED"];

export type HospitalChatbotConsultationApiItem = {
  unread_count?: number;
  id: number;
  status: HospitalChatbotConsultationStatus;
  hospital: { id: number; name: string | null; logo?: { path?: string | null } | null };
  requester: { account_hospital_id: number | null; name: string | null };
  assigned_staff: { id: number | null; name: string | null };
  requested_at: string | null;
  connected_at: string | null;
  ended_at: string | null;
  canceled_at: string | null;
  close_reason: string | null;
  waiting_seconds: number | null;
  /** 연결→종료. 연결되지 않은 상담은 null이다. */
  duration_seconds?: number | null;
  last_message_at: string | null;
  last_message?: string | null;
  last_message_sequence: number;
  source_page_path: string | null;
  /** 상담을 부르기 직전에 요청자가 보던 Q&A. 서버가 요청 시점 본문을 복사해 둔다. */
  context_qna?: { id: number | null; question: string; answer: string | null } | null;
};

export type HospitalChatbotConsultationContext = {
  question: string;
  answer: string | null;
};

export type HospitalChatbotConsultationRow = {
  id: number;
  status: HospitalChatbotConsultationStatus;
  statusLabel: string;
  statusColor: (typeof HOSPITAL_CHATBOT_CONSULTATION_STATUSES)[number]["color"];
  hospitalName: string;
  hospitalId?: number;
  logoUrl?: string | null;
  unreadCount?: number;
  lastMessage?: string | null;
  lastActivityAt?: string | null;
  requestedAtRaw?: string | null;
  requesterName: string;
  assignedStaffId: number | null;
  assignedStaffName: string;
  requestedAt: string;
  waitingSeconds: number | null;
  waitingLabel: string;
  connectedAt: string;
  closedAt: string;
  durationSeconds: number | null;
  durationLabel: string;
  closeReason: string | null;
  sourcePagePath: string | null;
  contextQna: HospitalChatbotConsultationContext | null;
};

const CLOSE_REASON_LABELS: Record<string, string> = {
  AGENT_COMPLETED: "상담원 종료",
  USER_CANCELED: "사용자 취소",
  USER_ENDED: "사용자 종료",
  WAITING_TIMEOUT: "대기 시간 초과",
};

export function closeReasonLabel(reason: string | null): string | null {
  if (!reason) return null;
  return CLOSE_REASON_LABELS[reason] ?? reason;
}

/** 초를 "3분 12초" 형태로 바꾼다. 한 시간을 넘기면 분 단위까지만 보여준다. */
export function formatWaitingDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return "-";

  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  if (hours > 0) return `${hours}시간 ${minutes}분`;
  if (minutes > 0) return `${minutes}분 ${total % 60}초`;
  return `${total}초`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";

  return new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" }).format(parsed);
}

/**
 * 상담 시간 표기. 대기 시간과 같은 규칙이다.
 *
 * 두 값이 같은 목록에서 나란히 보이므로 표기가 갈라지면 안 된다. 본문을 복사하는
 * 대신 이름만 따로 두어, 표기를 고칠 일이 생겨도 한 군데만 고치면 되게 한다.
 */
export const formatDurationLabel = formatWaitingDuration;

export function normalizeHospitalChatbotConsultation(
  item: HospitalChatbotConsultationApiItem,
): HospitalChatbotConsultationRow {
  const status = HOSPITAL_CHATBOT_CONSULTATION_STATUSES.find((entry) => entry.value === item.status);

  return {
    id: item.id,
    status: item.status,
    statusLabel: status?.label ?? item.status,
    statusColor: status?.color ?? "gray",
    unreadCount: item.unread_count ?? 0,
    hospitalId: item.hospital.id,
    logoUrl: resolveMediaAssetUrl(item.hospital.logo),
    lastMessage: item.last_message,
    lastActivityAt: item.last_message_at || item.requested_at,
    requestedAtRaw: item.requested_at,
    hospitalName: item.hospital.name?.trim() || `병의원 #${item.hospital.id}`,
    requesterName: item.requester.name?.trim() || "-",
    assignedStaffId: item.assigned_staff.id,
    assignedStaffName: item.assigned_staff.name?.trim() || "-",
    requestedAt: formatDateTime(item.requested_at),
    waitingSeconds: item.waiting_seconds,
    waitingLabel: formatWaitingDuration(item.waiting_seconds),
    // formatDateTime이 빈 값에 "-"를 돌려주므로 따로 감싸지 않는다.
    connectedAt: formatDateTime(item.connected_at),
    // 종료와 취소는 서로 다른 칸에 담기지만 목록에서는 "끝난 시각" 하나면 된다.
    closedAt: formatDateTime(item.ended_at || item.canceled_at),
    durationSeconds: item.duration_seconds ?? null,
    durationLabel: formatDurationLabel(item.duration_seconds ?? null),
    closeReason: closeReasonLabel(item.close_reason),
    sourcePagePath: item.source_page_path,
    contextQna: normalizeConsultationContext(item.context_qna),
  };
}

/**
 * 맥락 Q&A를 화면용으로 다듬는다.
 *
 * 질문이 비면 보여 줄 것이 없다. 답변만 남은 카드는 무엇에 대한 답인지 알 수 없어
 * 오히려 헷갈린다. 맥락을 남기지 않고 바로 부른 상담도 흔하므로 null이 정상이다.
 */
export function normalizeConsultationContext(
  context: HospitalChatbotConsultationApiItem["context_qna"],
): HospitalChatbotConsultationContext | null {
  const question = context?.question?.trim();
  if (!question) return null;

  const answer = context?.answer?.trim();
  return { question, answer: answer || null };
}

export type HospitalChatbotConsultationQuery = {
  status: HospitalChatbotConsultationStatus[];
  page: number;
};

export function buildHospitalChatbotConsultationQuery(query: HospitalChatbotConsultationQuery) {
  return {
    status: query.status.join(","),
    page: query.page,
  };
}

/** 대기 중인 상담만 연결 버튼을 노출한다. */
export function canClaim(row: HospitalChatbotConsultationRow): boolean {
  return row.status === "WAITING";
}

/** 담당 상담원만 종료할 수 있다. 백엔드도 같은 규칙으로 거절한다. */
export function canEnd(row: HospitalChatbotConsultationRow, staffId: number | null): boolean {
  return row.status === "CONNECTED" && staffId !== null && row.assignedStaffId === staffId;
}

export type HospitalChatbotMessageApiItem = {
  id: number;
  consultation_id: number;
  sequence: number;
  sender_type: "HOSPITAL_USER" | "AGENT" | "SYSTEM";
  sender_name: string | null;
  client_message_id: string | null;
  message_type: string;
  content: string;
  created_at: string | null;
};

export type HospitalChatbotMessageRow = HospitalChatbotMessageApiItem & {
  mine: boolean;
  timeLabel: string;
};

/** 말풍선 옆 시:분. 파싱할 수 없으면 비운다. */
export function formatMessageTime(value: string | null): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit" }).format(
    parsed,
  );
}

export function normalizeHospitalChatbotMessage(item: HospitalChatbotMessageApiItem): HospitalChatbotMessageRow {
  return {
    ...item,
    // 상담원 화면이므로 AGENT가 "내" 쪽이다.
    mine: item.sender_type === "AGENT",
    timeLabel: formatMessageTime(item.created_at),
  };
}

/**
 * 순번으로 중복을 거르고 정렬해 합친다.
 * 실시간과 재조회가 같은 메시지를 줘도 한 번만 남는다.
 */
export function mergeMessages(
  current: HospitalChatbotMessageRow[],
  incoming: HospitalChatbotMessageRow[],
): HospitalChatbotMessageRow[] {
  const bySequence = new Map<number, HospitalChatbotMessageRow>();
  for (const message of [...current, ...incoming]) bySequence.set(message.sequence, message);

  return [...bySequence.values()].sort((left, right) => left.sequence - right.sequence);
}

export function lastSequenceOf(messages: HospitalChatbotMessageRow[]): number {
  return messages.length === 0 ? 0 : messages[messages.length - 1].sequence;
}

/**
 * 재시도 중복을 막는 키.
 *
 * crypto.randomUUID는 secure context에서만 존재한다. LAN 주소로 열면 없으므로
 * 그대로 부르면 전송이 통째로 실패한다. SDK와 같은 폴백을 둔다.
 */
export function randomClientMessageId(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();

  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
