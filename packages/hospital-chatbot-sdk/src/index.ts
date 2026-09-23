export type HospitalChatbotQna = {
  id: number;
  category: string;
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
  timezone: string;
  checked_at: string;
  is_available: boolean;
  reason: HospitalChatbotAvailabilityReason;
  message: string | null;
  next_open_at: string | null;
};

export type HospitalChatbotConsultationStatus = "WAITING" | "CONNECTED" | "ENDED" | "CANCELED";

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
type PendingMessage = {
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
  loadQnas: (context: { signal: AbortSignal }) => Promise<HospitalChatbotQna[]>;
  /** 상담원 연결 가능 여부. 주지 않으면 상태 영역에 기본 안내만 표시한다. */
  loadAvailability?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotAvailability>;
  /** 새로고침·위젯 재열기 후 진행 중인 상담을 복구한다. */
  loadActiveConsultation?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotConsultation | null>;
  /** 상담원 연결 요청. requestConsultation이 없으면 연결 버튼을 감춘다. */
  requestConsultation?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotConsultation>;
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
    signal: AbortSignal;
  }) => Promise<{ items: HospitalChatbotMessage[]; lastSequence: number }>;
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

type ViewState = "loading" | "categories" | "questions" | "answer" | "error" | "waiting" | "connected" | "closed";

/** 실시간 구독은 Phase 4에서 붙인다. 그때까지는 상담이 열려 있는 동안만 짧게 폴링한다. */
const CONSULTATION_POLL_INTERVAL_MS = 5000;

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

const SDK_STYLES = `
  :host {
    all: initial;
    color-scheme: light;
    --beaulab-gradient-start: #d6249f;
    --beaulab-gradient-end: #7c3aed;
    --beaulab-accent: #7c3aed;
    --beaulab-surface: #ffffff;
    --beaulab-canvas: #f7f6fb;
    --beaulab-text: #2a2340;
    --beaulab-muted: #7a7490;
    --beaulab-line: #ebe6f5;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button { font: inherit; }
  .root { position: fixed; right: 24px; bottom: 24px; z-index: 2147483000; font-family: "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: var(--beaulab-text); }
  .launcher { width: 56px; height: 56px; border: 0; border-radius: 50%; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; display: grid; place-items: center; box-shadow: 0 14px 30px rgba(124, 58, 237, .32); transition: transform .16s ease, filter .16s ease; }
  .launcher:hover { filter: brightness(1.06); transform: translateY(-2px); }
  .launcher:focus-visible, .close:focus-visible, .back:focus-visible, .question:focus-visible, .retry:focus-visible { outline: 3px solid #c9a6ff; outline-offset: 3px; }
  .launcher svg { width: 26px; height: 26px; }
  .panel { position: absolute; right: 0; bottom: 70px; width: min(340px, calc(100vw - 32px)); height: min(600px, calc(100vh - 112px)); overflow: hidden; border: 1px solid var(--beaulab-line); border-radius: 18px; background: var(--beaulab-canvas); box-shadow: 0 24px 64px rgba(53, 27, 92, .22); display: none; grid-template-rows: auto 1fr auto auto; }
  .panel[data-open="true"] { display: grid; }
  .panel:focus { outline: none; }
  .header { min-height: 60px; padding: 14px 16px; background: linear-gradient(90deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .brand-mark { width: 28px; height: 28px; flex: none; border-radius: 9px; background: #fff; display: grid; place-items: center; }
  .brand-mark svg { width: 17px; height: 17px; color: var(--beaulab-gradient-start); }
  .title { margin: 0; font-size: 15px; line-height: 1.35; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .close { width: 30px; height: 30px; flex: none; border: 0; background: transparent; color: inherit; border-radius: 9px; display: grid; place-items: center; }
  .close svg { width: 18px; height: 18px; }
  .close:hover { background: rgba(255, 255, 255, .16); }
  .body { min-height: 0; overflow-y: auto; padding: 16px; }
  .intro { margin: 0 0 14px; padding: 13px 15px; border-radius: 4px 14px 14px 14px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); font-size: 13px; line-height: 1.65; color: #4a4360; }
  .section-title { margin: 18px 2px 8px; color: var(--beaulab-muted); font-size: 11px; line-height: 1.4; font-weight: 700; }
  .questions { display: flex; flex-direction: column; gap: 8px; }
  .question { width: 100%; border: 1px solid #e3d9f7; border-radius: 12px; background: var(--beaulab-surface); padding: 12px 14px; color: #3d3459; text-align: left; font-size: 13px; line-height: 1.55; }
  .question:hover { border-color: var(--beaulab-accent); background: #faf7ff; }
  .answer-question { margin: 0 0 12px auto; max-width: 86%; border-radius: 14px 4px 14px 14px; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; padding: 11px 14px; font-size: 13px; line-height: 1.55; }
  .answer { margin: 0; white-space: pre-wrap; border-radius: 4px 14px 14px 14px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); padding: 14px 15px; color: #423a5c; font-size: 13px; line-height: 1.72; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .back { min-height: 34px; border: 1px solid #d9c9f5; border-radius: 999px; padding: 0 14px; color: var(--beaulab-accent); background: var(--beaulab-surface); font-size: 12px; font-weight: 600; }
  .back:hover { background: #f5efff; }
  .footer { min-height: 38px; padding: 10px 16px; border-top: 1px solid var(--beaulab-line); background: var(--beaulab-surface); color: var(--beaulab-muted); font-size: 11px; line-height: 1.4; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .center { min-height: 240px; display: grid; place-content: center; gap: 12px; padding: 20px; text-align: center; white-space: pre-line; color: var(--beaulab-muted); font-size: 13px; line-height: 1.6; }
  .spinner { width: 26px; height: 26px; margin: 0 auto; border: 3px solid #e7ddfa; border-top-color: var(--beaulab-accent); border-radius: 50%; animation: spin .8s linear infinite; }
  .retry { min-height: 38px; border: 0; border-radius: 999px; padding: 0 18px; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; font-weight: 700; font-size: 12px; }
  .empty { margin: 0; padding: 26px 18px; border: 1px dashed #ddd0f4; border-radius: 13px; background: rgba(255,255,255,.7); text-align: center; color: var(--beaulab-muted); font-size: 13px; line-height: 1.6; }
  .category { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 600; }
  .category-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .category-count { flex: none; min-width: 22px; padding: 2px 7px; border-radius: 999px; background: #f1eafd; color: var(--beaulab-accent); font-size: 11px; font-weight: 700; text-align: center; }
  .crumb { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; }
  .crumb-back { width: 28px; height: 28px; flex: none; border: 1px solid #e3d9f7; border-radius: 9px; background: var(--beaulab-surface); color: var(--beaulab-accent); font-size: 17px; line-height: 1; }
  .crumb-back:hover { background: #f5efff; }
  .crumb-back:focus-visible { outline: 3px solid #c9a6ff; outline-offset: 3px; }
  .crumb-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 700; color: #3d3459; }
  .qna-context { margin: 0 0 14px; padding: 12px 14px; border: 1px solid #e3d9f7; border-left: 3px solid var(--beaulab-accent); border-radius: 4px 12px 12px 4px; background: #faf7ff; }
  .qna-context-label { display: block; margin-bottom: 6px; color: var(--beaulab-accent); font-size: 10.5px; font-weight: 700; }
  .qna-context-question { margin: 0 0 6px; font-size: 12.5px; font-weight: 700; color: #3d3459; line-height: 1.5; }
  .qna-context-answer { margin: 0; font-size: 12px; line-height: 1.6; color: #6b6383; white-space: pre-wrap; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .log { display: flex; flex-direction: column; gap: 8px; margin: 0 0 14px; }
  .log-empty { margin: 0; padding: 20px 0; text-align: center; color: var(--beaulab-muted); font-size: 12px; }
  .bubble { max-width: 86%; display: flex; flex-direction: column; gap: 3px; padding: 10px 13px; font-size: 13px; line-height: 1.55; }
  .bubble-name { font-size: 11px; font-weight: 700; color: var(--beaulab-accent); }
  .bubble-text { margin: 0; white-space: pre-wrap; word-break: break-word; }
  .bubble-time { font-size: 10px; color: var(--beaulab-muted); align-self: flex-end; }
  .bubble.mine { margin-left: auto; border-radius: 14px 4px 14px 14px; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; }
  .bubble.mine .bubble-time { color: rgba(255, 255, 255, .78); }
  .bubble.mine.pending { opacity: .62; }
  .bubble.theirs { margin-right: auto; border-radius: 4px 14px 14px 14px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); color: #423a5c; }
  .bubble.failed { background: #fdf4f5; border: 1px solid #f0d2d6; color: #8f3742; }
  .bubble.failed .bubble-text { color: #8f3742; }
  .bubble-retry { align-self: flex-end; border: 0; background: transparent; padding: 0; color: #a4404b; font-size: 11px; font-weight: 700; text-decoration: underline; }
  .send { min-height: 38px; flex: none; border: 0; border-radius: 999px; padding: 0 16px; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; font-weight: 700; font-size: 12px; }
  .send:disabled { background: #cfc6e4; cursor: not-allowed; }
  .send:focus-visible { outline: 3px solid #c9a6ff; outline-offset: 3px; }
  .composer input:not(:disabled) { background: var(--beaulab-surface); color: var(--beaulab-text); }
  .connect-row { margin-top: 18px; }
  .connect-cta { min-height: 42px; flex: 1 1 auto; border: 0; border-radius: 999px; padding: 0 18px; background: linear-gradient(135deg, var(--beaulab-gradient-start), var(--beaulab-gradient-end)); color: #fff; font-weight: 700; font-size: 13px; }
  .connect-cta:disabled { background: #cfc6e4; cursor: not-allowed; }
  .connect-cta:focus-visible, .cancel:focus-visible { outline: 3px solid #c9a6ff; outline-offset: 3px; }
  .notice { margin: 0 0 14px; padding: 13px 15px; border-radius: 13px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); font-size: 13px; line-height: 1.65; color: #4a4360; }
  .notice strong { color: var(--beaulab-accent); }
  .waiting-dots { display: inline-flex; gap: 4px; vertical-align: middle; margin-left: 6px; }
  .waiting-dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--beaulab-accent); animation: pulse 1.2s ease-in-out infinite; }
  .waiting-dots i:nth-child(2) { animation-delay: .2s; }
  .waiting-dots i:nth-child(3) { animation-delay: .4s; }
  .elapsed { margin: 0 0 14px; text-align: center; color: var(--beaulab-muted); font-size: 12px; line-height: 1.5; }
  .cancel { min-height: 34px; border: 1px solid #e6d4d4; border-radius: 999px; padding: 0 14px; color: #a4404b; background: var(--beaulab-surface); font-size: 12px; font-weight: 600; }
  .cancel:hover { background: #fdf4f5; }
  .composer-dock { padding: 12px 16px 0; background: var(--beaulab-canvas); border-top: 1px solid var(--beaulab-line); }
  .composer-dock:empty { display: none; }
  .composer { display: flex; gap: 8px; align-items: center; }
  .composer input { flex: 1; min-width: 0; min-height: 38px; border: 1px solid var(--beaulab-line); border-radius: 999px; padding: 0 14px; background: #f3f0f9; color: var(--beaulab-muted); font-size: 13px; }
  .composer input:disabled { cursor: not-allowed; }
  .composer-hint { margin: 8px 2px 10px; color: var(--beaulab-muted); font-size: 11px; line-height: 1.5; }
  .alert { margin: 0 0 14px; padding: 12px 14px; border-radius: 12px; border: 1px solid #f0d2d6; background: #fdf4f5; color: #8f3742; font-size: 13px; line-height: 1.6; }
  @keyframes pulse { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 520px) {
    .root { right: 16px; bottom: 16px; }
    .panel { position: fixed; inset: 12px 12px 84px; width: auto; height: auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    .launcher { transition: none; }
    .spinner { animation-duration: 1.6s; }
    .waiting-dots i { animation: none; opacity: .7; }
  }
`;

const BRAND_ICON =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.5 3v5.2L4.7 17a2.4 2.4 0 0 0 2.1 3.6h10.4a2.4 2.4 0 0 0 2.1-3.6L14.5 8.2V3M8 3h8M7.7 14h8.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CHAT_ICON =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 9h10M7 13h6m8-1a9 9 0 0 1-13.35 7.88L3 21l1.12-4.65A9 9 0 1 1 21 12Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

class HospitalChatbot implements HospitalChatbotInstance {
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private panel: HTMLElement | null = null;
  private body: HTMLElement | null = null;
  private composerDock: HTMLElement | null = null;
  private launcher: HTMLButtonElement | null = null;
  private abortController: AbortController | null = null;
  private qnas: HospitalChatbotQna[] = [];
  private selectedQnaId: number | null = null;
  private selectedCategory: string | null = null;
  /** 상담을 요청할 때 보고 있던 질문. 대화 맨 위에 맥락으로 남긴다. */
  private contextQnaId: number | null = null;
  private state: ViewState = "loading";
  private isOpen = false;
  private hasLoaded = false;
  private availability: HospitalChatbotAvailability | null = null;
  private footerStatus: HTMLElement | null = null;
  private errorMessage: string | null = null;
  private lastFocused: Element | null = null;
  private consultation: HospitalChatbotConsultation | null = null;
  private consultationPending = false;
  private consultationError: string | null = null;
  private consultationController: AbortController | null = null;
  /** 연결 요청·취소처럼 사용자가 시작한 호출. destroy()가 이것도 끊어야 한다. */
  private actionController: AbortController | null = null;
  private closedNotice: string | null = null;
  private messages: HospitalChatbotMessage[] = [];
  private pendingMessages: PendingMessage[] = [];
  private lastSequence = 0;
  private draft = "";
  private messagesController: AbortController | null = null;
  /** 메시지 전송. destroy()가 끊을 수 있도록 인스턴스에 둔다. */
  private sendController: AbortController | null = null;
  private unsubscribe: (() => void) | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private elapsedTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly config: HospitalChatbotConfig) {
    this.isOpen = config.initiallyOpen ?? false;
  }

  mount(target = this.config.mountTarget): void {
    if (this.host) return;
    if (typeof document === "undefined") throw new Error("HospitalChatbot.mount() must run in a browser.");

    this.host = document.createElement("div");
    this.host.dataset.beaulabHospitalChatbot = "";
    this.shadow = this.host.attachShadow({ mode: "open" });
    this.shadow.append(this.createStyle(), this.createRoot());
    this.host.addEventListener("keydown", this.handleKeyDown);
    (target ?? document.body).append(this.host);

    if (this.isOpen) void this.loadQnas();
  }

  open(): void {
    if (!this.host) this.mount();
    this.lastFocused = document.activeElement;
    this.isOpen = true;
    this.panel?.setAttribute("data-open", "true");
    this.updateLauncher();
    this.config.onEvent?.({ type: "opened" });
    if (this.hasLoaded) {
      this.panel?.focus();
      // 닫아 둔 사이에 상담원이 연결했거나 상담이 끝났을 수 있다.
      if (this.consultation && isActiveConsultation(this.consultation)) this.startConsultationTimers();
      void this.syncConsultation();
    } else {
      void this.loadQnas();
    }
  }

  close(): void {
    this.isOpen = false;
    // 닫혀 있는 동안은 폴링하지 않는다. open()이 어차피 다시 읽는다.
    this.stopConsultationTimers();
    this.panel?.setAttribute("data-open", "false");
    this.updateLauncher();
    this.config.onEvent?.({ type: "closed" });
    if (this.lastFocused instanceof HTMLElement && this.lastFocused.isConnected) this.lastFocused.focus();
    else this.launcher?.focus();
    this.lastFocused = null;
  }

  destroy(): void {
    this.abortController?.abort();
    this.abortController = null;
    this.consultationController?.abort();
    this.consultationController = null;
    this.actionController?.abort();
    this.actionController = null;
    this.messagesController?.abort();
    this.messagesController = null;
    this.sendController?.abort();
    this.sendController = null;
    this.stopRealtime();
    this.stopConsultationTimers();
    this.host?.removeEventListener("keydown", this.handleKeyDown);
    this.host?.remove();
    this.host = null;
    this.shadow = null;
    this.panel = null;
    this.body = null;
    this.composerDock = null;
    this.launcher = null;
    this.qnas = [];
    this.selectedQnaId = null;
    this.selectedCategory = null;
    this.contextQnaId = null;
    this.hasLoaded = false;
    this.availability = null;
    this.footerStatus = null;
    this.errorMessage = null;
    this.lastFocused = null;
    this.consultation = null;
    this.consultationPending = false;
    this.consultationError = null;
    this.closedNotice = null;
    this.messages = [];
    this.pendingMessages = [];
    this.lastSequence = 0;
    this.draft = "";
    this.state = "loading";
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.isOpen) return;
    event.stopPropagation();
    this.close();
  };

  private title(): string {
    return this.config.title ?? "뷰랩스 챗봇";
  }

  /** 런처는 닫혀 있을 때 대화 아이콘, 열려 있을 때 닫기 아이콘을 보여준다. */
  private updateLauncher(): void {
    if (!this.launcher) return;
    this.launcher.innerHTML = this.isOpen ? CLOSE_ICON : CHAT_ICON;
    this.launcher.setAttribute("aria-label", this.isOpen ? `${this.title()} 닫기` : `${this.title()} 열기`);
    this.launcher.setAttribute("aria-expanded", String(this.isOpen));
  }

  private createStyle(): HTMLStyleElement {
    const style = document.createElement("style");
    style.textContent = SDK_STYLES;
    return style;
  }

  private createRoot(): HTMLElement {
    const root = document.createElement("div");
    root.className = "root";

    this.panel = document.createElement("section");
    this.panel.className = "panel";
    this.panel.dataset.open = String(this.isOpen);
    this.panel.setAttribute("role", "dialog");
    this.panel.setAttribute("aria-label", this.title());
    this.panel.tabIndex = -1;
    this.panel.append(this.createHeader());

    this.body = document.createElement("div");
    this.body.className = "body";
    this.panel.append(this.body);

    // 입력 영역은 body 밖에 둔다. 안에 두면 메시지와 함께 스크롤되어 위로 밀린다.
    this.composerDock = document.createElement("div");
    this.composerDock.className = "composer-dock";
    this.panel.append(this.composerDock);
    this.render();

    const footer = document.createElement("div");
    footer.className = "footer";
    this.footerStatus = document.createElement("span");
    footer.append(this.footerStatus);
    this.renderFooter();
    this.panel.append(footer);

    this.launcher = document.createElement("button");
    this.launcher.type = "button";
    this.launcher.className = "launcher";
    this.updateLauncher();
    this.launcher.addEventListener("click", () => {
      if (this.isOpen) this.close();
      else this.open();
    });

    root.append(this.panel, this.launcher);
    return root;
  }

  private createHeader(): HTMLElement {
    const header = document.createElement("header");
    header.className = "header";

    const brand = document.createElement("div");
    brand.className = "brand";
    const mark = document.createElement("span");
    mark.className = "brand-mark";
    mark.innerHTML = BRAND_ICON;
    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = this.title();
    brand.append(mark, title);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "close";
    close.setAttribute("aria-label", `${this.title()} 닫기`);
    close.innerHTML = CLOSE_ICON;
    close.addEventListener("click", () => this.close());
    header.append(brand, close);
    return header;
  }

  /** 상담 운영시간은 Q&A 사용과 무관하므로 상태 영역에만 반영한다. */
  private renderFooter(): void {
    if (!this.footerStatus) return;

    if (this.consultation && isActiveConsultation(this.consultation)) {
      this.footerStatus.textContent =
        this.consultation.status === "WAITING" ? "상담원을 기다리는 중입니다." : "상담원과 연결되었습니다.";
      return;
    }

    if (!this.config.loadAvailability) {
      this.footerStatus.textContent = "Q&A는 언제든지 확인할 수 있습니다.";
      return;
    }
    if (!this.availability) {
      this.footerStatus.textContent = "상담 가능 시간 확인 중";
      return;
    }
    this.footerStatus.textContent = this.availability.is_available
      ? "지금 상담원 연결이 가능합니다."
      : (this.availability.message ?? "상담원 연결 시간이 아닙니다.");
  }

  private async loadAvailability(signal: AbortSignal): Promise<void> {
    const load = this.config.loadAvailability;
    if (!load) return;

    try {
      const availability = await load({ signal });
      if (signal.aborted) return;
      this.availability = availability;
      this.config.onEvent?.({
        type: "availability-loaded",
        isAvailable: availability.is_available,
        reason: availability.reason,
      });
    } catch {
      // 운영시간 조회 실패는 Q&A 사용을 막지 않는다. 확인 불가 상태로 둔다.
      if (signal.aborted) return;
      this.availability = null;
    } finally {
      if (!signal.aborted) this.renderFooter();
    }
  }

  /**
   * 진행 중인 상담을 서버에서 다시 읽는다.
   * 새로고침·위젯 재열기 직후의 복구와, 대기 중 폴링이 같은 경로를 쓴다.
   */
  private async syncConsultation(): Promise<void> {
    const load = this.config.loadActiveConsultation;
    if (!load) return;

    this.consultationController?.abort();
    const controller = new AbortController();
    this.consultationController = controller;

    try {
      const consultation = await load({ signal: controller.signal });
      if (controller.signal.aborted || this.consultationController !== controller) return;
      this.applyConsultation(consultation);
    } catch {
      // 조회 실패는 Q&A 사용을 막지 않는다. 다음 폴링에서 다시 시도한다.
    }
  }

  /**
   * 상담 상태를 반영하고 화면을 맞춘다.
   *
   * 상담이 끝나거나 취소되면 Q&A 메뉴로 돌아간다. 답변을 읽는 중이었다면 그 화면은 유지한다.
   */
  private applyConsultation(next: HospitalChatbotConsultation | null): void {
    const previous = this.consultation;
    const previousStatus = previous?.status ?? null;
    this.consultation = next;

    if (next && next.status !== previousStatus) {
      this.config.onEvent?.({
        type: "consultation-status-changed",
        consultationId: next.id,
        status: next.status,
      });
    }

    if (next && isActiveConsultation(next)) {
      this.closedNotice = null;
      this.state = next.status === "WAITING" ? "waiting" : "connected";
      this.startConsultationTimers();

      // 대기 중에도 구독한다. 상담 채널이 연결 사실을 바로 실어 오므로
      // 폴링 주기를 기다리지 않고 전환된다.
      this.startRealtime(next.id);

      if (next.status === "CONNECTED") {
        // 연결 직후와 재접속 직후에 대화를 맞춘다.
        void this.syncMessages(next.id);
      }

      this.render();
      this.renderFooter();
      return;
    }

    this.stopRealtime();
    this.stopConsultationTimers();

    // 진행 중이던 상담이 사라졌다. 상담원이 종료했거나 대기 시간이 초과된 것이다.
    // 화면을 말없이 Q&A로 되돌리면 사용자는 무슨 일이 있었는지 알 수 없다.
    const wasActive = previous !== null && isActiveConsultation(previous);
    if (wasActive) {
      this.messages = [];
      this.pendingMessages = [];
      this.lastSequence = 0;
      this.draft = "";
      this.contextQnaId = null;
      const closed = next ?? previous;
      this.closedNotice = closedNotice(previousStatus, closed);
      this.state = "closed";
      this.config.onEvent?.({ type: "consultation-closed", consultationId: previous.id });
    } else if (this.state === "waiting" || this.state === "connected") {
      this.state = "categories";
    }

    this.render();
    this.renderFooter();
  }

  /**
   * 빠진 메시지를 받아 온다.
   *
   * 실시간으로 받은 순번이 내가 아는 것보다 2 이상 앞서면 중간이 비었다는 뜻이다.
   * 그때도 이 경로로 메운다(PRD 15.6).
   */
  private async syncMessages(consultationId: number): Promise<void> {
    const load = this.config.loadMessages;
    if (!load) return;

    this.messagesController?.abort();
    const controller = new AbortController();
    this.messagesController = controller;

    try {
      const result = await load({
        consultationId,
        afterSequence: this.lastSequence > 0 ? this.lastSequence : null,
        signal: controller.signal,
      });
      if (controller.signal.aborted || this.messagesController !== controller) return;

      result.items.forEach((message) => this.acceptMessage(message, { silent: true }));
      this.render();
    } catch {
      // 조회 실패는 대화를 막지 않는다. 다음 구독 이벤트나 재조회에서 다시 맞춘다.
    }
  }

  /**
   * 받은 메시지를 대화에 넣는다.
   *
   * 순번으로 중복을 걸러내므로 실시간과 재조회가 같은 메시지를 줘도 한 번만 남는다.
   */
  private acceptMessage(message: HospitalChatbotMessage, options: { silent?: boolean } = {}): void {
    if (this.messages.some((item) => item.sequence === message.sequence)) return;

    this.messages.push(message);
    this.messages.sort((left, right) => left.sequence - right.sequence);
    this.lastSequence = Math.max(this.lastSequence, message.sequence);

    // 낙관적으로 그려 둔 내 메시지는 서버 응답이 오면 치운다.
    if (message.client_message_id !== null) {
      this.pendingMessages = this.pendingMessages.filter(
        (pending) => pending.clientMessageId !== message.client_message_id,
      );
    }

    if (!options.silent) {
      this.config.onEvent?.({
        type: "message-received",
        consultationId: message.consultation_id,
        sequence: message.sequence,
      });
    }
  }

  private startRealtime(consultationId: number): void {
    const subscribe = this.config.subscribeConsultation;
    if (!subscribe || this.unsubscribe) return;

    this.unsubscribe = subscribe({
      consultationId,
      onMessage: (message) => {
        // 끊겼다 붙는 사이에 놓친 것이 있으면 먼저 메운다.
        if (message.sequence > this.lastSequence + 1) {
          void this.syncMessages(consultationId);
          return;
        }

        this.acceptMessage(message);
        this.render();
      },
      onConsultationChanged: (consultation) => this.applyConsultation(consultation),
    });
  }

  private stopRealtime(): void {
    if (this.unsubscribe === null) return;

    try {
      this.unsubscribe();
    } catch {
      // 해제 실패는 무시한다. 어차피 인스턴스를 버리는 중이다.
    }

    this.unsubscribe = null;
  }

  private async sendMessage(): Promise<void> {
    const send = this.config.sendMessage;
    const consultation = this.consultation;
    const content = this.draft.trim();
    if (!send || !consultation || content === "" || content.length > MAX_MESSAGE_LENGTH) return;

    const clientMessageId = randomClientMessageId();
    this.pendingMessages.push({ clientMessageId, content, failed: false });
    this.draft = "";
    this.render();

    const controller = new AbortController();
    this.sendController = controller;

    try {
      const message = await send({
        consultationId: consultation.id,
        content,
        clientMessageId,
        signal: controller.signal,
      });
      // destroy() 이후 늦게 도착한 응답은 버린다.
      if (controller.signal.aborted) return;

      this.acceptMessage(message, { silent: true });
      this.config.onEvent?.({
        type: "message-sent",
        consultationId: message.consultation_id,
        sequence: message.sequence,
      });
    } catch {
      if (controller.signal.aborted) return;
      // 실패한 말풍선은 남겨 두고 다시 보낼 수 있게 표시한다. 입력한 내용을 잃지 않는다.
      const pending = this.pendingMessages.find((item) => item.clientMessageId === clientMessageId);
      if (pending) pending.failed = true;
    } finally {
      if (this.sendController === controller) this.sendController = null;
      if (!controller.signal.aborted) this.render();
    }
  }

  private retryPending(clientMessageId: string): void {
    const pending = this.pendingMessages.find((item) => item.clientMessageId === clientMessageId);
    if (!pending) return;

    this.pendingMessages = this.pendingMessages.filter((item) => item.clientMessageId !== clientMessageId);
    this.draft = pending.content;
    this.render();
  }

  private startConsultationTimers(): void {
    if (this.pollTimer === null && this.config.loadActiveConsultation) {
      this.pollTimer = setInterval(() => void this.syncConsultation(), CONSULTATION_POLL_INTERVAL_MS);
    }
    // 대기 경과 시간만 1초마다 다시 그린다. 전체 화면을 다시 만들지 않는다.
    if (this.elapsedTimer === null) {
      this.elapsedTimer = setInterval(() => this.renderElapsed(), 1000);
    }
  }

  private stopConsultationTimers(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.elapsedTimer !== null) {
      clearInterval(this.elapsedTimer);
      this.elapsedTimer = null;
    }
  }

  private async requestConsultation(): Promise<void> {
    const request = this.config.requestConsultation;
    if (!request || this.consultationPending) return;

    // 답변을 보다가 눌렀다면 그 질문이 상담의 출발점이다.
    if (this.selectedQnaId !== null) this.contextQnaId = this.selectedQnaId;

    this.consultationPending = true;
    this.consultationError = null;
    // 종료 화면에서 누른 재시도도 버튼 상태가 즉시 바뀌어야 한다.
    if (this.state === "closed") this.render();
    this.renderFooter();

    this.actionController?.abort();
    const controller = new AbortController();
    this.actionController = controller;

    try {
      const consultation = await request({ signal: controller.signal });
      if (controller.signal.aborted || this.actionController !== controller) return;
      this.config.onEvent?.({ type: "consultation-requested", consultationId: consultation.id });
      this.applyConsultation(consultation);
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof Error && error.message ? error.message : "상담원 연결을 요청하지 못했습니다.";
      this.consultationError = message;
      this.config.onEvent?.({ type: "error", message });
      // 운영시간이 막 끝났을 수도 있으니 서버 상태를 다시 읽어 안내를 맞춘다.
      void this.syncConsultation();
      this.render();
    } finally {
      if (this.actionController === controller) {
        this.actionController = null;
        this.consultationPending = false;
        if (this.state === "closed") this.render();
        this.renderFooter();
      }
    }
  }

  /**
   * 대기 중 취소와 상담 중 종료를 한 경로로 처리한다.
   * 어느 쪽이든 서버가 최종 상태를 돌려주고, 사유 코드는 서버가 남긴다.
   */
  private async closeConsultation(intent: "cancel" | "end"): Promise<void> {
    const close = intent === "cancel" ? this.config.cancelConsultation : this.config.endConsultation;
    const consultation = this.consultation;
    if (!close || !consultation || this.consultationPending) return;

    this.consultationPending = true;
    this.consultationError = null;
    this.render();

    this.actionController?.abort();
    const controller = new AbortController();
    this.actionController = controller;

    try {
      const next = await close({ consultationId: consultation.id, signal: controller.signal });
      if (controller.signal.aborted || this.actionController !== controller) return;
      this.config.onEvent?.({
        type: intent === "cancel" ? "consultation-canceled" : "consultation-ended",
        consultationId: consultation.id,
      });
      this.applyConsultation(next);
    } catch (error) {
      if (controller.signal.aborted) return;
      const fallback =
        intent === "cancel" ? "상담 요청을 취소하지 못했습니다." : "상담을 종료하지 못했습니다.";
      const message = error instanceof Error && error.message ? error.message : fallback;
      this.consultationError = message;
      this.config.onEvent?.({ type: "error", message });
      // 누르기 직전에 상담원이 연결했거나 먼저 종료했을 수 있다. 서버 상태를 다시 읽어 화면을 맞춘다.
      void this.syncConsultation();
      this.render();
    } finally {
      if (this.actionController === controller) {
        this.actionController = null;
        this.consultationPending = false;
        this.renderFooter();
      }
    }
  }

  private async loadQnas(): Promise<void> {
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.state = "loading";
    this.render();

    try {
      const qnas = await this.config.loadQnas({ signal: controller.signal });
      if (controller.signal.aborted || this.abortController !== controller) return;
      this.qnas = [...qnas].sort((left, right) => left.sort_order - right.sort_order || left.id - right.id);
      this.state = "categories";
      this.hasLoaded = true;
      this.errorMessage = null;
      this.config.onEvent?.({ type: "qnas-loaded", count: this.qnas.length });
      this.render();
      if (this.isOpen) this.panel?.focus();
      void this.loadAvailability(controller.signal);
      void this.syncConsultation();
    } catch (error) {
      if (controller.signal.aborted || this.abortController !== controller) return;
      const message = error instanceof Error && error.message ? error.message : "Q&A를 불러오지 못했습니다.";
      this.state = "error";
      this.hasLoaded = false;
      this.errorMessage = message;
      this.config.onEvent?.({ type: "error", message });
      this.render();
    }
  }

  private render(): void {
    if (!this.body) return;
    this.body.replaceChildren();
    this.renderComposer();

    if (this.state === "loading") {
      const center = this.element("div", "center");
      center.append(this.element("span", "spinner"), this.text("Q&A를 불러오는 중입니다."));
      this.body.append(center);
      return;
    }

    if (this.state === "error") {
      const center = this.element("div", "center");
      center.append(this.text(`${this.errorMessage ?? "Q&A를 불러오지 못했습니다."}\n잠시 후 다시 시도해 주세요.`));
      const retry = this.element("button", "connect-cta") as HTMLButtonElement;
      retry.type = "button";
      retry.textContent = "다시 시도";
      retry.addEventListener("click", () => void this.loadQnas());
      center.append(retry);
      this.body.append(center);
      return;
    }

    if (this.state === "waiting" || this.state === "connected") {
      this.renderConsultation();
      return;
    }

    if (this.state === "closed") {
      this.renderClosed();
      return;
    }

    if (this.state === "categories") {
      this.renderCategories();
      return;
    }

    if (this.state === "answer") {
      const selected = this.qnas.find((item) => item.id === this.selectedQnaId);
      if (!selected) {
        this.state = "categories";
        this.render();
        return;
      }

      const question = this.element("p", "answer-question");
      question.textContent = selected.question;
      const answer = this.element("p", "answer");
      answer.textContent = selected.answer;
      const back = this.element("button", "back") as HTMLButtonElement;
      back.type = "button";
      back.textContent = "다른 질문 보기";
      back.addEventListener("click", () => {
        this.selectedQnaId = null;
        // 보고 있던 분류로 돌아간다. 처음으로 튕기면 다시 찾아 들어가야 한다.
        this.state = this.selectedCategory === null ? "categories" : "questions";
        this.render();
      });
      const actions = this.element("div", "actions");
      actions.append(back);
      this.appendConnectAction(actions);
      this.body.append(question, answer, actions);
      this.appendConnectHint();
      return;
    }

    this.appendConsultationError();

    // 여기는 2depth. 고른 분류의 질문만 보여준다.
    const category = this.selectedCategory;
    const items = category === null ? [] : this.grouped().get(category);

    if (category === null || items === undefined || items.length === 0) {
      // 분류가 사라졌거나 비었으면 1depth로 되돌린다.
      this.selectedCategory = null;
      this.state = "categories";
      this.render();
      return;
    }

    this.body.append(this.backRow(category));

    const list = this.element("div", "questions");
    items.forEach((qna) => {
      const button = this.element("button", "question") as HTMLButtonElement;
      button.type = "button";
      button.textContent = qna.question;
      button.addEventListener("click", () => {
        this.selectedQnaId = qna.id;
        this.state = "answer";
        this.config.onEvent?.({ type: "question-selected", qnaId: qna.id });
        this.render();
      });
      list.append(button);
    });
    this.body.append(list);

    const actions = this.element("div", "actions connect-row");
    this.appendConnectAction(actions);
    if (actions.childElementCount > 0) this.body.append(actions);
    this.appendConnectHint();
  }

  /** 1depth. 분류만 보여주고 고르면 질문 목록으로 들어간다. */
  private renderCategories(): void {
    if (!this.body) return;

    this.appendConsultationError();

    const intro = this.element("p", "intro");
    intro.textContent = this.config.greeting ?? "안녕하세요. 궁금한 항목을 선택하면 바로 안내해 드릴게요.";
    this.body.append(intro);

    const groups = this.grouped();

    if (groups.size === 0) {
      const empty = this.element("p", "empty");
      empty.textContent = "현재 등록된 질문이 없습니다.";
      this.body.append(empty);

      // 볼 질문이 없을수록 사람에게 연결할 길이 필요하다(PRD SDK-S02 Empty State).
      const emptyActions = this.element("div", "actions connect-row");
      this.appendConnectAction(emptyActions);
      if (emptyActions.childElementCount > 0) this.body.append(emptyActions);
      this.appendConnectHint();
      return;
    }

    const heading = this.element("h3", "section-title");
    heading.textContent = "무엇을 도와드릴까요?";
    this.body.append(heading);

    const list = this.element("div", "questions");
    groups.forEach((items, category) => {
      const button = this.element("button", "question category") as HTMLButtonElement;
      button.type = "button";

      const label = this.element("span", "category-label");
      label.textContent = category;
      const count = this.element("span", "category-count");
      count.textContent = `${items.length}`;
      button.append(label, count);

      button.addEventListener("click", () => {
        this.selectedCategory = category;
        this.state = "questions";
        this.render();
      });
      list.append(button);
    });
    this.body.append(list);

    const actions = this.element("div", "actions connect-row");
    this.appendConnectAction(actions);
    if (actions.childElementCount > 0) this.body.append(actions);
    this.appendConnectHint();
  }

  /**
   * 연결 요청이 실패하면 활성 상담이 없어 Q&A 화면으로 돌아온다.
   * 여기서 안내하지 않으면 사용자는 버튼을 눌렀는데 아무 일도 없었다고 느낀다.
   */
  private appendConsultationError(): void {
    if (!this.body || !this.consultationError) return;

    const error = this.element("p", "alert");
    error.setAttribute("role", "alert");
    error.textContent = this.consultationError;
    this.body.append(error);
  }

  /**
   * 분류별로 묶는다. Q&A는 이미 sort_order로 정렬되어 있으므로
   * 삽입 순서가 곧 표시 순서가 된다.
   */
  private grouped(): Map<string, HospitalChatbotQna[]> {
    const groups = new Map<string, HospitalChatbotQna[]>();

    for (const qna of this.qnas) {
      const category = qna.category || "기타";
      const group = groups.get(category);
      if (group) group.push(qna);
      else groups.set(category, [qna]);
    }

    return groups;
  }

  /** 2depth 상단의 현재 분류 표시와 되돌아가기. */
  private backRow(category: string): HTMLElement {
    const row = this.element("div", "crumb");

    const back = this.element("button", "crumb-back") as HTMLButtonElement;
    back.type = "button";
    back.setAttribute("aria-label", "분류 목록으로 돌아가기");
    back.textContent = "\u2039";
    back.addEventListener("click", () => {
      this.selectedCategory = null;
      this.state = "categories";
      this.render();
    });

    const title = this.element("span", "crumb-title");
    title.textContent = category;

    row.append(back, title);
    return row;
  }

  /**
   * `상담원 연결` 버튼을 붙인다.
   *
   * 요청 어댑터가 없으면(Q&A 전용 구성) 아무것도 붙이지 않는다.
   * 진행 중인 상담이 있으면 그 화면이 따로 뜨므로 여기서는 필요 없다.
   */
  private appendConnectAction(container: HTMLElement): void {
    if (!this.config.requestConsultation) return;
    if (this.consultation && isActiveConsultation(this.consultation)) return;

    const connect = this.element("button", "connect-cta") as HTMLButtonElement;
    connect.type = "button";
    connect.disabled = this.consultationPending || this.availability?.is_available !== true;
    connect.textContent = this.consultationPending ? "연결 요청 중..." : "상담원 연결";
    connect.addEventListener("click", () => void this.requestConsultation());
    container.append(connect);
  }

  /** 버튼이 잠겨 있으면 왜 잠겼는지 알려준다. */
  private appendConnectHint(): void {
    if (!this.body || !this.config.requestConsultation) return;
    if (this.consultation && isActiveConsultation(this.consultation)) return;
    if (this.availability?.is_available === true) return;

    const hint = this.element("p", "composer-hint");
    hint.textContent = this.availability
      ? (this.availability.message ?? "지금은 상담원 연결 시간이 아닙니다.")
      : "상담 가능 시간을 확인하고 있습니다.";
    this.body.append(hint);
  }

  /**
   * 대기·연결 화면.
   *
   * 메시지 송수신은 Phase 4에서 붙는다. 지금은 입력창을 보여 주되 비활성으로 둔다(PRD D-06).
   */
  private renderConsultation(): void {
    if (!this.body) return;

    const consultation = this.consultation;
    if (!consultation) {
      this.state = "questions";
      this.render();
      return;
    }

    const waiting = consultation.status === "WAITING";

    const notice = this.element("p", "notice");
    if (waiting) {
      notice.append(this.text("상담원을 연결하고 있습니다. 잠시만 기다려 주세요."));
      const dots = this.element("span", "waiting-dots");
      dots.innerHTML = "<i></i><i></i><i></i>";
      notice.append(dots);
    } else {
      const name = consultation.assigned_staff_name;
      notice.append(this.text(name ? `${name} 상담원과 연결되었습니다.` : "상담원과 연결되었습니다."));
    }
    this.body.append(notice);

    const elapsed = this.element("p", "elapsed");
    elapsed.dataset.role = "elapsed";
    this.body.append(elapsed);
    this.renderElapsed();

    if (this.consultationError) {
      const error = this.element("p", "empty");
      error.setAttribute("role", "alert");
      error.textContent = this.consultationError;
      this.body.append(error);
    }

    // 무엇을 묻다가 사람을 불렀는지는 대기 중에도 보여야 한다.
    this.appendQnaContext();

    // 연결 후에는 대화가 본문의 주인공이다. 입력 영역은 renderComposer가 패널 바닥에 그린다.
    if (!waiting) {
      this.appendConversation();
      // 새 메시지가 보이도록 아래로 붙인다.
      this.body.scrollTop = this.body.scrollHeight;
    }
  }

  /**
   * 입력 영역을 패널 바닥에 그린다.
   *
   * body 안에 두면 메시지와 함께 스크롤되어 대화가 길어질수록 위로 밀린다.
   * 상담 중이 아닐 때는 비워 두고, 비면 CSS가 영역째 감춘다.
   */
  private renderComposer(): void {
    const dock = this.composerDock;
    if (!dock) return;

    dock.replaceChildren();

    const consultation = this.consultation;
    if (!consultation || (this.state !== "waiting" && this.state !== "connected")) return;

    const waiting = consultation.status === "WAITING";
    const canSend = !waiting && Boolean(this.config.sendMessage);

    const composer = this.element("div", "composer");
    const input = document.createElement("input");
    input.type = "text";
    input.disabled = !canSend;
    input.value = this.draft;
    input.maxLength = MAX_MESSAGE_LENGTH;
    input.placeholder = waiting
      ? "상담원이 연결되면 입력할 수 있습니다."
      : canSend
        ? "메시지를 입력하세요."
        : "메시지를 보낼 수 없습니다.";
    input.setAttribute("aria-label", "상담 메시지 입력");
    // 매 글자마다 다시 그리면 포커스가 날아간다. 값만 들고 있는다.
    input.addEventListener("input", () => {
      this.draft = input.value;
      this.updateSendState();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      void this.sendMessage();
    });
    composer.append(input);

    if (canSend) {
      const send = this.element("button", "send") as HTMLButtonElement;
      send.type = "button";
      send.dataset.role = "send";
      send.textContent = "전송";
      send.disabled = this.draft.trim() === "";
      send.addEventListener("click", () => void this.sendMessage());
      composer.append(send);
    }

    // 대기 중에는 요청 취소, 연결 후에는 상담 종료. 서버에 남는 사유도 서로 다르다.
    const intent = waiting ? "cancel" : "end";
    const adapter = waiting ? this.config.cancelConsultation : this.config.endConsultation;

    if (adapter) {
      const close = this.element("button", "cancel") as HTMLButtonElement;
      close.type = "button";
      close.disabled = this.consultationPending;
      close.textContent = this.consultationPending
        ? waiting
          ? "취소 중..."
          : "종료 중..."
        : waiting
          ? "요청 취소"
          : "상담 종료";
      close.addEventListener("click", () => void this.closeConsultation(intent));
      composer.append(close);
    }

    dock.append(composer);

    const hint = this.element("p", "composer-hint");
    hint.textContent = waiting
      ? "대기 중에는 메시지를 보낼 수 없습니다. 창을 닫아도 요청은 유지됩니다."
      : "창을 닫아도 상담은 유지됩니다.";
    dock.append(hint);
  }

  /**
   * 상담이 끝났음을 알리는 화면.
   *
   * 여기서 바로 새 상담을 요청할 수 있다. 종료된 상담은 다시 열 수 없으므로
   * 재시도는 항상 새 세션을 만든다(PRD 11.4-4).
   */
  private renderClosed(): void {
    if (!this.body) return;

    const notice = this.element("p", "notice");
    notice.setAttribute("role", "status");
    notice.textContent = this.closedNotice ?? "상담이 종료되었습니다.";
    this.body.append(notice);

    // 재시도가 실패하면(운영시간 종료 등) 이 화면에 그대로 머물므로 사유를 여기서 보여준다.
    if (this.consultationError) {
      const error = this.element("p", "alert");
      error.setAttribute("role", "alert");
      error.textContent = this.consultationError;
      this.body.append(error);
    }

    // 여기서는 질문 목록으로만 보낸다. 새 상담은 거기 있는 `상담원 연결`로 시작한다.
    const back = this.element("button", "connect-cta") as HTMLButtonElement;
    back.type = "button";
    back.textContent = "질문 목록으로 이동";
    back.addEventListener("click", () => {
      this.closedNotice = null;
      this.consultationError = null;
      this.selectedCategory = null;
      this.state = "categories";
      this.render();
      this.renderFooter();
    });

    const actions = this.element("div", "actions");
    actions.append(back);
    this.body.append(actions);
  }

  /** 주고받은 메시지와 아직 전송 중인 내 메시지를 함께 그린다. */
  private appendConversation(): void {
    if (!this.body) return;

    const log = this.element("div", "log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-live", "polite");

    if (this.messages.length === 0 && this.pendingMessages.length === 0) {
      const empty = this.element("p", "log-empty");
      empty.textContent = "대화를 시작해 보세요.";
      log.append(empty);
    }

    this.messages.forEach((message) => {
      const mine = message.sender_type === "HOSPITAL_USER";
      const bubble = this.element("div", mine ? "bubble mine" : "bubble theirs");

      if (!mine && message.sender_name !== null) {
        const name = this.element("span", "bubble-name");
        name.textContent = message.sender_name;
        bubble.append(name);
      }

      const text = this.element("p", "bubble-text");
      text.textContent = message.content;
      bubble.append(text);

      const time = this.element("span", "bubble-time");
      time.textContent = formatMessageTime(message.created_at);
      bubble.append(time);

      log.append(bubble);
    });

    this.pendingMessages.forEach((pending) => {
      const bubble = this.element("div", pending.failed ? "bubble mine failed" : "bubble mine pending");

      const text = this.element("p", "bubble-text");
      text.textContent = pending.content;
      bubble.append(text);

      if (pending.failed) {
        const retry = this.element("button", "bubble-retry") as HTMLButtonElement;
        retry.type = "button";
        retry.textContent = "전송 실패 · 다시 쓰기";
        retry.addEventListener("click", () => this.retryPending(pending.clientMessageId));
        bubble.append(retry);
      } else {
        const time = this.element("span", "bubble-time");
        time.textContent = "보내는 중";
        bubble.append(time);
      }

      log.append(bubble);
    });

    this.body.append(log);
  }

  /**
   * 상담을 요청하기 직전에 보던 질문과 답변을 대화 맨 위에 남긴다.
   *
   * 사용자는 무엇을 묻다가 사람을 불렀는지 기억하고, 상담원은 그 맥락을 안 상태로 시작한다.
   */
  private appendQnaContext(): void {
    if (!this.body || this.contextQnaId === null) return;

    const qna = this.qnas.find((item) => item.id === this.contextQnaId);
    if (!qna) return;

    const card = this.element("div", "qna-context");

    const label = this.element("span", "qna-context-label");
    label.textContent = "이 질문을 보다가 상담을 요청했습니다";
    card.append(label);

    const question = this.element("p", "qna-context-question");
    question.textContent = qna.question;
    card.append(question);

    const answer = this.element("p", "qna-context-answer");
    answer.textContent = qna.answer;
    card.append(answer);

    this.body.append(card);
  }

  /** 전송 버튼만 켜고 끈다. 입력할 때마다 전체를 다시 그리지 않기 위해서다. */
  private updateSendState(): void {
    const send = this.composerDock?.querySelector<HTMLButtonElement>('[data-role="send"]');
    if (send) send.disabled = this.draft.trim() === "";
  }

  /** 경과 시간만 갈아 끼운다. 매초 전체를 다시 그리면 포커스가 날아간다. */
  private renderElapsed(): void {
    const target = this.body?.querySelector<HTMLElement>('[data-role="elapsed"]');
    const consultation = this.consultation;
    if (!target || !consultation) return;

    const since = consultation.status === "WAITING" ? consultation.requested_at : consultation.connected_at;
    const seconds = elapsedSeconds(since);

    if (seconds === null) {
      target.textContent = "";
      return;
    }

    target.textContent =
      consultation.status === "WAITING"
        ? `대기 시간 ${formatDuration(seconds)}`
        : `상담 시간 ${formatDuration(seconds)}`;
  }

  private element(tag: string, className: string): HTMLElement {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  }

  private text(content: string): Text {
    return document.createTextNode(content);
  }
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

export function createHospitalChatbot(config: HospitalChatbotConfig): HospitalChatbotInstance {
  return new HospitalChatbot(config);
}
