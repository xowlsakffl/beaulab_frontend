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
  | "CONFIGURATION_UNAVAILABLE";

export type HospitalChatbotAvailability = {
  timezone: string;
  checked_at: string;
  is_available: boolean;
  reason: HospitalChatbotAvailabilityReason;
  message: string | null;
  next_open_at: string | null;
};

export type HospitalChatbotEvent =
  | { type: "opened" }
  | { type: "closed" }
  | { type: "qnas-loaded"; count: number }
  | { type: "question-selected"; qnaId: number }
  | { type: "error"; message: string }
  | { type: "availability-loaded"; isAvailable: boolean; reason: HospitalChatbotAvailabilityReason };

export type HospitalChatbotConfig = {
  loadQnas: (context: { signal: AbortSignal }) => Promise<HospitalChatbotQna[]>;
  /** 상담원 연결 가능 여부. 주지 않으면 상태 영역에 기본 안내만 표시한다. */
  loadAvailability?: (context: { signal: AbortSignal }) => Promise<HospitalChatbotAvailability>;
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

type ViewState = "loading" | "questions" | "answer" | "error";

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
  .panel { position: absolute; right: 0; bottom: 70px; width: min(340px, calc(100vw - 32px)); height: min(600px, calc(100vh - 112px)); overflow: hidden; border: 1px solid var(--beaulab-line); border-radius: 18px; background: var(--beaulab-canvas); box-shadow: 0 24px 64px rgba(53, 27, 92, .22); display: none; grid-template-rows: auto 1fr auto; }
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
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 520px) {
    .root { right: 16px; bottom: 16px; }
    .panel { position: fixed; inset: 12px 12px 84px; width: auto; height: auto; }
  }
  @media (prefers-reduced-motion: reduce) { .launcher { transition: none; } .spinner { animation-duration: 1.6s; } }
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
  private launcher: HTMLButtonElement | null = null;
  private abortController: AbortController | null = null;
  private qnas: HospitalChatbotQna[] = [];
  private selectedQnaId: number | null = null;
  private state: ViewState = "loading";
  private isOpen = false;
  private hasLoaded = false;
  private availability: HospitalChatbotAvailability | null = null;
  private footerStatus: HTMLElement | null = null;
  private errorMessage: string | null = null;
  private lastFocused: Element | null = null;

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
    if (this.hasLoaded) this.panel?.focus();
    else void this.loadQnas();
  }

  close(): void {
    this.isOpen = false;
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
    this.host?.removeEventListener("keydown", this.handleKeyDown);
    this.host?.remove();
    this.host = null;
    this.shadow = null;
    this.panel = null;
    this.body = null;
    this.launcher = null;
    this.qnas = [];
    this.selectedQnaId = null;
    this.hasLoaded = false;
    this.availability = null;
    this.footerStatus = null;
    this.errorMessage = null;
    this.lastFocused = null;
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
      this.state = "questions";
      this.hasLoaded = true;
      this.errorMessage = null;
      this.config.onEvent?.({ type: "qnas-loaded", count: this.qnas.length });
      this.render();
      if (this.isOpen) this.panel?.focus();
      void this.loadAvailability(controller.signal);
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

    if (this.state === "loading") {
      const center = this.element("div", "center");
      center.append(this.element("span", "spinner"), this.text("Q&A를 불러오는 중입니다."));
      this.body.append(center);
      return;
    }

    if (this.state === "error") {
      const center = this.element("div", "center");
      center.append(this.text(`${this.errorMessage ?? "Q&A를 불러오지 못했습니다."}\n잠시 후 다시 시도해 주세요.`));
      const retry = this.element("button", "retry") as HTMLButtonElement;
      retry.type = "button";
      retry.textContent = "다시 시도";
      retry.addEventListener("click", () => void this.loadQnas());
      center.append(retry);
      this.body.append(center);
      return;
    }

    if (this.state === "answer") {
      const selected = this.qnas.find((item) => item.id === this.selectedQnaId);
      if (!selected) {
        this.state = "questions";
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
        this.state = "questions";
        this.render();
      });
      const actions = this.element("div", "actions");
      actions.append(back);
      this.body.append(question, answer, actions);
      return;
    }

    const intro = this.element("p", "intro");
    intro.textContent = this.config.greeting ?? "안녕하세요. 궁금한 항목을 선택하면 바로 안내해 드릴게요.";
    this.body.append(intro);

    if (this.qnas.length === 0) {
      const empty = this.element("p", "empty");
      empty.textContent = "현재 등록된 질문이 없습니다.";
      this.body.append(empty);
      return;
    }

    const categories = new Map<string, HospitalChatbotQna[]>();
    for (const qna of this.qnas) {
      const category = qna.category || "기타";
      const group = categories.get(category);
      if (group) group.push(qna);
      else categories.set(category, [qna]);
    }

    categories.forEach((items, category) => {
      const heading = this.element("h3", "section-title");
      heading.textContent = category;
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
      this.body?.append(heading, list);
    });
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

export function createHospitalChatbot(config: HospitalChatbotConfig): HospitalChatbotInstance {
  return new HospitalChatbot(config);
}
