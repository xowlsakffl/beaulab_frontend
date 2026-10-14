export type HospitalChatbotQna = {
  id: number;
  parent_id?: number | null;
  depth?: number;
  /** 이전 서버 응답 호환용. 대화 분기는 parent_id를 사용한다. */
  folder_id?: number | null;
  /** 폴더가 소분류면 그 대분류. 최상위면 비어 있다. */
  parent_folder_id?: number | null;
  folder_name?: string | null;
  /** 소분류면 그 대분류 이름. 최상위면 비어 있다. */
  parent_folder_name?: string | null;
  /** folder_id가 정본이다. 이 값은 이관 전 데이터의 사본이다. */
  category?: string;
  question: string;
  answer: string;
  sort_order: number;
};

export type HospitalChatbotAvailabilityReason =
  | "OPEN"
  | "OUTSIDE_HOURS"
  | "CLOSED_DATE"
  | "CONFIGURATION_UNAVAILABLE"
  /** 관리자가 상담원 연결을 즉시 중단한 상태. 요일·휴무일 설정보다 우선한다. */
  | "FORCE_CLOSED";

export type HospitalChatbotAvailability = {
  operating_schedule?: {
    periods: { days: number[]; opens_at: string; closes_at: string }[];
    break_starts_at: string | null;
    break_ends_at: string | null;
    holidays: string[];
    from: string;
    to: string;
  } | null;
  welcome_message?: string;
  timezone: string;
  checked_at: string;
  is_available: boolean;
  reason: HospitalChatbotAvailabilityReason;
  message: string | null;
  next_open_at: string | null;
};

export type HospitalChatbotConsultationStatus = "WAITING" | "CONNECTED" | "ENDED" | "CANCELED";

/**
 * 상담을 요청하기 직전에 보던 질문.
 *
 * 서버가 요청 시점 본문을 복사해 둔 것이라 Q&A가 그 뒤 바뀌어도 그대로다.
 */
export type HospitalChatbotConsultationContextQna = {
  id: number | null;
  question: string;
  answer: string | null;
};

export type HospitalChatbotConsultation = {
  id: number;
  status: HospitalChatbotConsultationStatus;
  requested_at: string | null;
  connected_at: string | null;
  ended_at: string | null;
  canceled_at: string | null;
  close_reason: string | null;
  assigned_staff_name: string | null;
  last_message_sequence: number;
  context_qna?: HospitalChatbotConsultationContextQna | null;
};

export type HospitalChatbotMessageSender = "HOSPITAL_USER" | "AGENT" | "SYSTEM";

export type HospitalChatbotMessage = {
  id: number;
  consultation_id: number;
  sequence: number;
  sender_type: HospitalChatbotMessageSender;
  sender_name: string | null;
  client_message_id: string | null;
  message_type: string;
  content: string;
  created_at: string | null;
};

/** 아직 서버 응답을 받지 못한 내 메시지. 화면에만 존재한다. */
export type PendingMessage = {
  clientMessageId: string;
  content: string;
  failed: boolean;
};

export type HospitalChatbotEvent =
  | { type: "opened" }
  | { type: "closed" }
  | { type: "qnas-loaded"; count: number }
  | { type: "question-selected"; qnaId: number }
  | { type: "error"; message: string }
  | { type: "availability-loaded"; isAvailable: boolean; reason: HospitalChatbotAvailabilityReason }
  | { type: "consultation-requested"; consultationId: number }
  | { type: "consultation-canceled"; consultationId: number }
  | { type: "consultation-ended"; consultationId: number }
  | { type: "message-sent"; consultationId: number; sequence: number }
  | { type: "message-received"; consultationId: number; sequence: number }
  | { type: "consultation-status-changed"; consultationId: number; status: HospitalChatbotConsultationStatus }
  /**
   * 상담이 끝났다. 활성 상담 조회는 종료·취소를 구분해 주지 않으므로 사유는 싣지 않는다.
   * 사유까지 필요해지면 Phase 5의 기록 조회에서 가져온다.
   */
  | { type: "consultation-closed"; consultationId: number };

/**
 * 상담 관련 어댑터는 모두 선택이다.
 * 주지 않으면 SDK는 Q&A 전용으로 동작하고 상담원 연결 버튼을 노출하지 않는다.
 */
export type HospitalChatbotConfig = {
  /** 호스트 디자인 토큰. 생략하면 뷰랩 기본 브랜드를 사용한다. */
  theme?: {
    primary?: string;
    accent?: string;
    surface?: string;
    canvas?: string;
    text?: string;
    muted?: string;
    line?: string;
    fontFamily?: string;
  };
  loadQnas: (context: { signal: AbortSignal }) => Promise<HospitalChatbotQna[]>;
  /** 상담원 연결 가능 여부. 주지 않으면 상태 영역에 기본 안내만 표시한다. */
  loadAvailability?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotAvailability>;
  /** 새로고침·위젯 재열기 후 진행 중인 상담을 복구한다. */
  loadActiveConsultation?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotConsultation | null>;
  /** 상담원 연결 요청. requestConsultation이 없으면 연결 버튼을 감춘다. */
  requestConsultation?: (context: {
    /** 직전에 보던 질문. 서버가 상담에 붙여 상담원 화면까지 실어 보낸다. */
    contextQnaId: number | null;
    signal: AbortSignal;
  }) => Promise<HospitalChatbotConsultation>;
  /** 대기 중 취소. 없으면 취소 버튼을 감춘다. */
  cancelConsultation?: (context: {
    consultationId: number;
    signal: AbortSignal;
  }) => Promise<HospitalChatbotConsultation | null>;
  /**
   * 상담 중 사용자 종료. 없으면 종료 버튼을 감춘다.
   * 취소와 종료는 서버에 서로 다른 사유로 남으므로 어댑터도 나눠 받는다(PRD D-09).
   */
  endConsultation?: (context: {
    consultationId: number;
    signal: AbortSignal;
  }) => Promise<HospitalChatbotConsultation | null>;
  /** 상담 메시지 조회. afterSequence 뒤의 것만 받아 재접속 후 빠진 구간을 메운다. */
  loadMessages?: (context: {
    consultationId: number;
    afterSequence: number | null;
    beforeSequence?: number;
    signal: AbortSignal;
  }) => Promise<{ items: HospitalChatbotMessage[]; lastSequence: number; hasOlder?: boolean }>;
  /** 메시지 전송. 같은 clientMessageId로 재시도해도 서버가 한 건만 남긴다. */
  sendMessage?: (context: {
    consultationId: number;
    content: string;
    clientMessageId: string;
    signal: AbortSignal;
  }) => Promise<HospitalChatbotMessage>;
  /**
   * 실시간 구독. 해제 함수를 돌려줘야 한다.
   *
   * SDK는 전송 수단을 모른다. Echo든 폴링이든 호스트가 정한다.
   * 주지 않으면 폴링만으로 동작하고 메시지는 전송·재조회 시점에만 갱신된다.
   */
  subscribeConsultation?: (context: {
    consultationId: number;
    onMessage: (message: HospitalChatbotMessage) => void;
    onInvalidated?: () => void;
    onConnectionChange?: (ready: boolean) => void;
    onConsultationChanged: (consultation: HospitalChatbotConsultation) => void;
  }) => () => void;
  title?: string;
  greeting?: string;
  mountTarget?: HTMLElement;
  initiallyOpen?: boolean;
  onEvent?: (event: HospitalChatbotEvent) => void;
};

export type HospitalChatbotInstance = {
  mount: (target?: HTMLElement) => void;
  open: () => void;
  close: () => void;
  destroy: () => void;
};

/** SDK가 한 번에 하나만 그리는 화면 상태. */
export type ViewState =
  "loading" | "categories" | "questions" | "answer" | "error" | "waiting" | "connected" | "closed";
