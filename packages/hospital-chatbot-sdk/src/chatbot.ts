import { CONSULTATION_POLL_INTERVAL_MS, isActiveConsultation } from "./format";
import { BRAND_ICON, CHAT_ICON, CLOSE_ICON } from "./icons";
import { SDK_STYLES } from "./styles";
import { syncConsultation } from "./consultation";
import { stopRealtime } from "./messaging";
import { render, renderElapsed, updateConnectState } from "./views";
import { openOperatingHours } from "./operating-hours";
import type {
  HospitalChatbotAvailability,
  HospitalChatbotConfig,
  HospitalChatbotConsultation,
  HospitalChatbotInstance,
  HospitalChatbotMessage,
  HospitalChatbotQna,
  PendingMessage,
  ViewState,
} from "./types";

/**
 * 상태와 수명주기를 들고 있는 본체. 화면 그리기는 views.ts가 맡는다.
 *
 * views가 상태를 그대로 읽어야 해서 멤버를 공개해 두었다. 패키지 밖으로는
 * createHospitalChatbot이 돌려주는 HospitalChatbotInstance만 노출되므로
 * 아래 멤버는 모두 내부 전용이다.
 */
export class HospitalChatbot implements HospitalChatbotInstance {
  host: HTMLDivElement | null = null;
  shadow: ShadowRoot | null = null;
  panel: HTMLElement | null = null;
  body: HTMLElement | null = null;
  composerDock: HTMLElement | null = null;
  launcher: HTMLButtonElement | null = null;
  abortController: AbortController | null = null;
  qnas: HospitalChatbotQna[] = [];
  selectedQnaId: number | null = null;
  qnaParentId: number | null = null;
  qnaTranscript: Pick<HospitalChatbotQna, "id" | "question" | "answer">[] = [];
  /** 상담을 요청할 때 보고 있던 질문. 대화 맨 위에 맥락으로 남긴다. */
  contextQnaId: number | null = null;
  state: ViewState = "loading";
  isOpen = false;
  hasLoaded = false;
  availability: HospitalChatbotAvailability | null = null;
  availabilityPending: Promise<void> | null = null;
  availabilitySignal: AbortSignal | null = null;
  closeOperatingHours: (() => void) | null = null;
  footerStatus: HTMLElement | null = null;
  errorMessage: string | null = null;
  lastFocused: Element | null = null;
  consultation: HospitalChatbotConsultation | null = null;
  consultationPending = false;

  /**
   * 지금 진행 중인 것이 무엇인지.
   *
   * consultationPending만으로는 요청 중인지 끝내는 중인지 알 수 없어, 연결을
   * 요청하는 동안 끝내기 버튼이 "취소 중..."이라고 거짓말을 했다.
   */
  consultationIntent: "request" | "cancel" | "end" | null = null;
  consultationError: string | null = null;
  consultationController: AbortController | null = null;
  /** 연결 요청·취소처럼 사용자가 시작한 호출. destroy()가 이것도 끊어야 한다. */
  actionController: AbortController | null = null;
  closedNotice: string | null = null;
  messages: HospitalChatbotMessage[] = [];
  pendingMessages: PendingMessage[] = [];
  lastSequence = 0;
  hasOlder = false;
  loadingOlder = false;
  olderError: string | null = null;
  olderController: AbortController | null = null;
  draft = "";
  messagesController: AbortController | null = null;
  /** 메시지 전송. destroy()가 끊을 수 있도록 인스턴스에 둔다. */
  sendController: AbortController | null = null;
  unsubscribe: (() => void) | null = null;
  realtimeReady = false;
  pollTimer: ReturnType<typeof setInterval> | null = null;
  elapsedTimer: ReturnType<typeof setInterval> | null = null;

  constructor(readonly config: HospitalChatbotConfig) {
    this.isOpen = config.initiallyOpen ?? false;
  }

  mount(target = this.config.mountTarget): void {
    if (this.host) return;
    if (typeof document === "undefined") throw new Error("HospitalChatbot.mount() must run in a browser.");

    this.host = document.createElement("div");
    this.host.dataset.beaulabHospitalChatbot = "";
    for (const [key, value] of Object.entries(this.config.theme ?? {})) {
      if (value) this.host.style.setProperty(`--beaulab-${key === "fontFamily" ? "font" : key}`, value);
    }
    this.shadow = this.host.attachShadow({ mode: "open" });
    this.shadow.append(this.createStyle(), this.createRoot());
    this.host.addEventListener("keydown", this.handleKeyDown);
    document.addEventListener("visibilitychange", this.handleVisibility);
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
      void syncConsultation(this);
    } else {
      void this.loadQnas();
    }
  }

  close(): void {
    this.closeOperatingHours?.();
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
    this.closeOperatingHours?.();
    this.abortController?.abort();
    this.abortController = null;
    this.consultationController?.abort();
    this.consultationController = null;
    this.actionController?.abort();
    this.actionController = null;
    this.messagesController?.abort();
    this.messagesController = null;
    this.olderController?.abort();
    this.olderController = null;
    this.hasOlder = false;
    this.loadingOlder = false;
    this.olderError = null;
    this.sendController?.abort();
    this.sendController = null;
    stopRealtime(this);
    this.stopConsultationTimers();
    this.host?.removeEventListener("keydown", this.handleKeyDown);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.host?.remove();
    this.host = null;
    this.shadow = null;
    this.panel = null;
    this.body = null;
    this.composerDock = null;
    this.launcher = null;
    this.qnas = [];
    this.selectedQnaId = null;
    this.qnaParentId = null;
    this.qnaTranscript = [];
    this.contextQnaId = null;
    this.hasLoaded = false;
    this.availability = null;
    this.availabilityPending = null;
    this.availabilitySignal = null;
    this.footerStatus = null;
    this.errorMessage = null;
    this.lastFocused = null;
    this.consultation = null;
    this.consultationPending = false;
    this.consultationIntent = null;
    this.consultationError = null;
    this.closedNotice = null;
    this.messages = [];
    this.pendingMessages = [];
    this.lastSequence = 0;
    this.draft = "";
    this.state = "loading";
  }

  /**
   * 활성 상담을 서버에서 다시 읽는다.
   *
   * 구현은 consultation.ts에 있다. 본체를 통해서도 부를 수 있게 남겨 둔다 —
   * 호출부와 테스트가 모듈 경로를 알 필요는 없다.
   */
  syncConsultation(): Promise<void> {
    return syncConsultation(this);
  }

  private readonly handleVisibility = (): void => {
    if (!document.hidden && this.isOpen) void syncConsultation(this);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.isOpen) return;
    event.stopPropagation();
    if (this.closeOperatingHours) {
      this.closeOperatingHours();
      return;
    }
    this.close();
  };

  title(): string {
    return this.config.title ?? "뷰랩스 챗봇";
  }

  /** 런처는 닫혀 있을 때 대화 아이콘, 열려 있을 때 닫기 아이콘을 보여준다. */
  updateLauncher(): void {
    if (!this.launcher) return;
    this.launcher.innerHTML = this.isOpen ? CLOSE_ICON : CHAT_ICON;
    this.launcher.setAttribute("aria-label", this.isOpen ? `${this.title()} 닫기` : `${this.title()} 열기`);
    this.launcher.setAttribute("aria-expanded", String(this.isOpen));
  }

  createStyle(): HTMLStyleElement {
    const style = document.createElement("style");
    style.textContent = SDK_STYLES;
    return style;
  }

  createRoot(): HTMLElement {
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
    render(this);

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

  createHeader(): HTMLElement {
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
    const heading = document.createElement("div");
    heading.className = "brand-heading";
    heading.append(title);
    if (this.config.loadAvailability) {
      const hours = document.createElement("button");
      hours.type = "button";
      hours.className = "hours-trigger";
      hours.textContent = "운영시간 보기";
      hours.setAttribute("aria-haspopup", "dialog");
      hours.addEventListener("click", () => openOperatingHours(this, hours));
      heading.append(hours);
    }
    brand.append(mark, heading);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "close";
    close.setAttribute("aria-label", `${this.title()} 닫기`);
    close.innerHTML = CLOSE_ICON;
    close.addEventListener("click", () => this.close());
    const actions = document.createElement("div");
    actions.className = "header-actions";
    const consultationActions = document.createElement("div");
    consultationActions.className = "consultation-actions";
    actions.append(consultationActions, close);
    header.append(brand, actions);
    return header;
  }

  /** 상담 운영시간은 Q&A 사용과 무관하므로 상태 영역에만 반영한다. */
  renderFooter(): void {
    if (!this.footerStatus) return;

    if (this.consultation && isActiveConsultation(this.consultation)) {
      this.footerStatus.textContent =
        this.consultation.status === "WAITING" ? "창을 닫아도 요청은 유지됩니다." : "창을 닫아도 상담은 유지됩니다.";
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

  loadAvailability(signal: AbortSignal): Promise<void> {
    if (this.availabilityPending && !this.availabilitySignal?.aborted) return this.availabilityPending;
    this.availabilitySignal = signal;
    this.availabilityPending = this.fetchAvailability(signal).finally(() => {
      if (this.availabilitySignal === signal) this.availabilityPending = null;
    });
    return this.availabilityPending;
  }

  private async fetchAvailability(signal: AbortSignal): Promise<void> {
    const load = this.config.loadAvailability;
    if (!load) return;

    try {
      const availability = await load({ signal });
      if (signal.aborted || this.availabilitySignal !== signal) return;
      this.availability = availability;
      const intro = this.body?.querySelector<HTMLElement>("[data-chatbot-welcome]");
      if (intro && availability.welcome_message) intro.textContent = availability.welcome_message;
      this.config.onEvent?.({
        type: "availability-loaded",
        isAvailable: availability.is_available,
        reason: availability.reason,
      });
    } catch {
      // 운영시간 조회 실패는 Q&A 사용을 막지 않는다. 확인 불가 상태로 둔다.
      if (signal.aborted || this.availabilitySignal !== signal) return;
      this.availability = null;
    } finally {
      if (!signal.aborted && this.availabilitySignal === signal) {
        updateConnectState(this);
        this.renderFooter();
      }
    }
  }

  /**
   * 진행 중인 상담을 서버에서 다시 읽는다.
   * 새로고침·위젯 재열기 직후의 복구와, 대기 중 폴링이 같은 경로를 쓴다.
   */
  startConsultationTimers(): void {
    if (this.pollTimer === null && this.config.loadActiveConsultation) {
      this.pollTimer = setInterval(() => {
        if (!this.realtimeReady && !document.hidden) void syncConsultation(this);
      }, CONSULTATION_POLL_INTERVAL_MS);
    }
    // 대기 경과 시간만 1초마다 다시 그린다. 전체 화면을 다시 만들지 않는다.
    if (this.elapsedTimer === null) {
      this.elapsedTimer = setInterval(() => renderElapsed(this), 1000);
    }
  }

  stopConsultationTimers(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.elapsedTimer !== null) {
      clearInterval(this.elapsedTimer);
      this.elapsedTimer = null;
    }
  }

  async loadQnas(): Promise<void> {
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.state = "loading";
    render(this);

    try {
      const qnas = await this.config.loadQnas({ signal: controller.signal });
      if (controller.signal.aborted || this.abortController !== controller) return;
      this.qnas = [...qnas].sort((left, right) => left.sort_order - right.sort_order || left.id - right.id);
      this.state = "categories";
      this.hasLoaded = true;
      this.errorMessage = null;
      this.config.onEvent?.({ type: "qnas-loaded", count: this.qnas.length });
      render(this);
      if (this.isOpen && !this.closeOperatingHours) this.panel?.focus();
      void this.loadAvailability(controller.signal);
      void syncConsultation(this);
    } catch (error) {
      if (controller.signal.aborted || this.abortController !== controller) return;
      const message = error instanceof Error && error.message ? error.message : "Q&A를 불러오지 못했습니다.";
      this.state = "error";
      this.hasLoaded = false;
      this.errorMessage = message;
      this.config.onEvent?.({ type: "error", message });
      render(this);
    }
  }
}
