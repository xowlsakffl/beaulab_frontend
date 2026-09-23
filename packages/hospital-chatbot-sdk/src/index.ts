export type HospitalChatbotQna = {
  id: number;
  category: string;
  question: string;
  answer: string;
  sort_order: number;
};

export type HospitalChatbotEvent =
  | { type: "opened" }
  | { type: "closed" }
  | { type: "qnas-loaded"; count: number }
  | { type: "question-selected"; qnaId: number }
  | { type: "error"; message: string };

export type HospitalChatbotConfig = {
  loadQnas: (context: { signal: AbortSignal }) => Promise<HospitalChatbotQna[]>;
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
  :host { all: initial; color-scheme: light; }
  *, *::before, *::after { box-sizing: border-box; }
  button { font: inherit; }
  .root { position: fixed; right: 24px; bottom: 24px; z-index: 2147483000; font-family: "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #172033; }
  .launcher { width: 58px; height: 58px; border: 0; border-radius: 18px; background: #1f4d8f; color: #fff; display: grid; place-items: center; box-shadow: 0 16px 35px rgba(18, 48, 91, .28); transition: transform .16s ease, background .16s ease; }
  .launcher:hover { background: #173d73; transform: translateY(-2px); }
  .launcher:focus-visible, .close:focus-visible, .back:focus-visible, .question:focus-visible, .retry:focus-visible { outline: 3px solid #8bbcff; outline-offset: 3px; }
  .launcher svg { width: 27px; height: 27px; }
  .panel { position: absolute; right: 0; bottom: 72px; width: min(390px, calc(100vw - 32px)); height: min(610px, calc(100vh - 112px)); overflow: hidden; border: 1px solid #dce5f1; border-radius: 22px; background: #f5f8fc; box-shadow: 0 24px 64px rgba(20, 37, 63, .24); display: none; grid-template-rows: auto 1fr; }
  .panel[data-open="true"] { display: grid; }
  .header { min-height: 76px; padding: 17px 18px; background: #17355f; color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .header-copy { min-width: 0; }
  .title { margin: 0; font-size: 17px; line-height: 1.35; font-weight: 750; letter-spacing: -.02em; }
  .subtitle { margin: 4px 0 0; color: #c8d9ef; font-size: 12px; line-height: 1.4; }
  .close, .back { border: 0; background: transparent; color: inherit; border-radius: 10px; display: grid; place-items: center; }
  .close { width: 36px; height: 36px; }
  .close:hover { background: rgba(255, 255, 255, .1); }
  .body { min-height: 0; overflow-y: auto; padding: 18px; }
  .intro { margin: 0 0 16px; padding: 15px 16px; border-radius: 6px 16px 16px 16px; background: #fff; box-shadow: 0 5px 18px rgba(31, 57, 92, .07); font-size: 14px; line-height: 1.65; color: #36445b; }
  .section-title { margin: 20px 2px 9px; color: #66758c; font-size: 12px; line-height: 1.4; font-weight: 700; }
  .questions { display: grid; gap: 8px; }
  .question { width: 100%; border: 1px solid #dbe4ef; border-radius: 13px; background: #fff; padding: 13px 14px; color: #24334b; text-align: left; font-size: 13px; line-height: 1.5; box-shadow: 0 2px 7px rgba(31, 57, 92, .035); }
  .question:hover { border-color: #8fb3e4; background: #fafdff; }
  .answer-question { margin: 0 0 12px auto; max-width: 86%; border-radius: 15px 5px 15px 15px; background: #1f4d8f; color: #fff; padding: 12px 14px; font-size: 13px; line-height: 1.55; }
  .answer { margin: 0; white-space: pre-wrap; border-radius: 5px 16px 16px 16px; background: #fff; padding: 15px 16px; color: #33435a; font-size: 14px; line-height: 1.72; box-shadow: 0 5px 18px rgba(31, 57, 92, .07); }
  .back { margin-top: 14px; min-height: 42px; width: 100%; border: 1px solid #9db7d9; color: #1f4d8f; background: #fff; font-size: 13px; font-weight: 700; }
  .back:hover { background: #edf4fc; }
  .center { min-height: 250px; display: grid; place-content: center; gap: 12px; padding: 20px; text-align: center; white-space: pre-line; color: #67758a; font-size: 13px; line-height: 1.6; }
  .spinner { width: 28px; height: 28px; margin: 0 auto; border: 3px solid #d8e4f3; border-top-color: #1f4d8f; border-radius: 50%; animation: spin .8s linear infinite; }
  .retry { min-height: 40px; border: 0; border-radius: 10px; padding: 0 18px; background: #1f4d8f; color: #fff; font-weight: 700; }
  .empty { margin: 0; padding: 28px 18px; border: 1px dashed #c9d6e6; border-radius: 14px; background: rgba(255,255,255,.65); text-align: center; color: #67758a; font-size: 13px; line-height: 1.6; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 520px) {
    .root { right: 16px; bottom: 16px; }
    .panel { position: fixed; inset: 12px 12px 84px; width: auto; height: auto; }
  }
  @media (prefers-reduced-motion: reduce) { .launcher { transition: none; } .spinner { animation-duration: 1.6s; } }
`;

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
    this.launcher?.setAttribute("aria-expanded", "true");
    this.config.onEvent?.({ type: "opened" });
    if (this.hasLoaded) this.panel?.focus();
    else void this.loadQnas();
  }

  close(): void {
    this.isOpen = false;
    this.panel?.setAttribute("data-open", "false");
    this.launcher?.setAttribute("aria-expanded", "false");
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
    this.errorMessage = null;
    this.lastFocused = null;
    this.state = "loading";
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.isOpen) return;
    event.stopPropagation();
    this.close();
  };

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
    this.panel.setAttribute("aria-label", this.config.title ?? "뷰랩 도움말");
    this.panel.tabIndex = -1;
    this.panel.append(this.createHeader());

    this.body = document.createElement("div");
    this.body.className = "body";
    this.panel.append(this.body);
    this.render();

    this.launcher = document.createElement("button");
    this.launcher.type = "button";
    this.launcher.className = "launcher";
    this.launcher.setAttribute("aria-label", "뷰랩 도움말 열기");
    this.launcher.setAttribute("aria-expanded", String(this.isOpen));
    this.launcher.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 9h10M7 13h6m8-1a9 9 0 0 1-13.35 7.88L3 21l1.12-4.65A9 9 0 1 1 21 12Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
    const copy = document.createElement("div");
    copy.className = "header-copy";
    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = this.config.title ?? "뷰랩 도움말";
    const subtitle = document.createElement("p");
    subtitle.className = "subtitle";
    subtitle.textContent = "병원 관리 중 궁금한 점을 찾아보세요.";
    copy.append(title, subtitle);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "close";
    close.setAttribute("aria-label", "도움말 닫기");
    close.textContent = "✕";
    close.addEventListener("click", () => this.close());
    header.append(copy, close);
    return header;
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
      this.body.append(question, answer, back);
      return;
    }

    const intro = this.element("p", "intro");
    intro.textContent = this.config.greeting ?? "안녕하세요. 궁금한 항목을 선택하면 바로 안내해 드릴게요.";
    this.body.append(intro);

    if (this.qnas.length === 0) {
      const empty = this.element("p", "empty");
      empty.textContent = "현재 안내할 Q&A가 없습니다.";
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
