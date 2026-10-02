/**
 * SDK는 Shadow DOM 안에서 돈다. 바깥 CSS가 들어오지 않으므로 Tailwind를 쓸 수 없고,
 * 번들러 없이 tsc만으로 빌드하므로 CSS 파일도 import할 수 없다. 그래서 문자열로 둔다.
 * 이 격리가 병의원 사이트의 스타일을 깨지 않는 근거이기도 하다(PRD HFE-02).
 */
export const SDK_STYLES = `
  :host {
    all: initial;
    color-scheme: light;
    --beaulab-primary: #f580ab;
    --beaulab-accent: #e04a82;
    --beaulab-surface: #ffffff;
    --beaulab-canvas: #f9fafb;
    --beaulab-text: #101828;
    --beaulab-muted: #667085;
    --beaulab-line: #eaecf0;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button, input { font: inherit; }
  button { cursor: pointer; }
  button:disabled { cursor: not-allowed; }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--beaulab-accent); outline-offset: 2px; }
  .send:hover:not(:disabled), .connect-cta:hover:not(:disabled) { background: var(--beaulab-accent); }
  .root { position: fixed; right: 24px; bottom: 24px; z-index: 2147483000; font-family: var(--beaulab-font, "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif); letter-spacing: 0; color: var(--beaulab-text); }
  .launcher { width: 56px; height: 56px; border: 0; border-radius: 50%; background: var(--beaulab-primary); color: #fff; display: grid; place-items: center; box-shadow: 0 14px 30px rgba(16, 24, 40, .16); transition: transform .16s ease, filter .16s ease; }
  .launcher:hover { filter: brightness(1.06); transform: translateY(-2px); }
  .launcher:focus-visible, .close:focus-visible, .back:focus-visible, .question:focus-visible { outline: 3px solid #ff8fb5; outline-offset: 3px; }
  .launcher svg { width: 26px; height: 26px; }
  .panel { position: absolute; right: 0; bottom: 70px; width: min(400px, calc(100vw - 32px)); height: min(700px, calc(100vh - 112px)); overflow: clip; border: 1px solid var(--beaulab-line); border-radius: 8px; background: var(--beaulab-canvas); box-shadow: 0 24px 64px rgba(16, 24, 40, .16); display: none; grid-template-rows: auto 1fr auto auto; }
  .panel[data-open="true"] { display: grid; }
  .panel:focus { outline: none; }
  .header { min-height: 60px; padding: 14px 16px; background: var(--beaulab-primary); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .brand-heading { min-width: 0; }
  .header-actions { display: flex; align-items: center; gap: 6px; flex: none; }
  .consultation-actions:empty { display: none; }
  .consultation-actions .cancel { min-height: 28px; padding: 0 8px; border-color: rgba(255,255,255,.6); color: #fff; background: transparent; font-size: 11px; font-weight: 500; }
  .consultation-actions .cancel:hover { background: rgba(255,255,255,.16); }
  .connection-waiting { flex-direction: row; align-items: center; flex-wrap: wrap; }
  .consultation-status { margin: 12px 0 6px; text-align: center; font-size: 11px; color: var(--beaulab-muted); }
  .hours-trigger { display: block; margin-top: 4px; padding: 0; border: 0; background: transparent; color: inherit; font-size: 11px; line-height: 1.5; }
  .hours-trigger:hover { text-decoration: underline; }
  .hours-overlay { position: absolute; inset: 0; z-index: 10; display: flex; align-items: flex-end; overflow: clip; contain: layout paint; background: rgba(16,24,40,.4); }
  .hours-sheet { width: 100%; height: 380px; max-height: 85%; min-height: 0; display: flex; flex-direction: column; border-radius: 20px 20px 0 0; background: var(--beaulab-surface); animation: hours-slide .25s ease-out; }
  .hours-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px 8px; gap: 12px; }
  .hours-title { margin: 0; font-size: 13px; font-weight: 600; color: var(--beaulab-muted); }
  .hours-close { display: grid; place-items: center; flex: none; width: 28px; height: 28px; padding: 5px; border: 0; border-radius: 50%; color: var(--beaulab-muted); background: #f2f4f7; }
  .hours-close:hover { background: var(--beaulab-line); }
  .hours-close svg { width: 18px; height: 18px; }
  .hours-content { padding: 0 18px 20px; overflow-y: auto; min-height: 0; overscroll-behavior: contain; font-size: 12px; line-height: 1.6; }
  .hours-periods, .hours-holidays { list-style: none; padding: 0; margin: 8px 0; }
  .hours-period { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; column-gap: 20px; padding: 7px 0; }
  .hours-days { min-width: 0; overflow-wrap: anywhere; }
  .hours-days::before { content: ''; display: inline-block; width: 5px; height: 5px; margin-right: 8px; vertical-align: middle; border-radius: 50%; background: #12b76a; }
  .hours-time { flex: none; font-variant-numeric: tabular-nums; }
  .hours-subtitle { margin: 20px 0 8px; color: var(--beaulab-muted); font-size: 12px; font-weight: 600; }
  .hours-holiday { padding: 6px 0; }
  .hours-holiday::before { content: ''; display: inline-block; width: 4px; height: 4px; margin-right: 10px; vertical-align: middle; border-radius: 50%; background: #98a2b3; }
  .hours-note { margin: 8px 0; color: var(--beaulab-muted); font-size: 11px; }
  .hours-loading { padding: 28px; }
  @keyframes hours-slide { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .brand-mark { width: 28px; height: 28px; flex: none; border-radius: 8px; background: #fff; display: grid; place-items: center; }
  .brand-mark svg { width: 17px; height: 17px; color: var(--beaulab-primary); }
  .title { margin: 0; font-size: 15px; line-height: 1.35; font-weight: 700; letter-spacing: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .close { width: 30px; height: 30px; flex: none; border: 0; background: transparent; color: inherit; border-radius: 8px; display: grid; place-items: center; }
  .close svg { width: 18px; height: 18px; }
  .close:hover { background: rgba(255, 255, 255, .16); }
  .body { min-height: 0; overflow-y: auto; padding: 16px; }
  .intro { margin: 0 0 14px; padding: 13px 15px; border-radius: 8px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); font-size: 13px; line-height: 1.65; color: var(--beaulab-text); }
  .section-title { margin: 18px 2px 8px; color: var(--beaulab-muted); font-size: 11px; line-height: 1.4; font-weight: 700; }
  .questions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: flex-start; gap: 8px; }
  .question, .qna-back { display: inline-flex; align-items: center; justify-content: center; flex: 0 1 auto; min-width: 0; max-width: 100%; min-height: 28px; border: 0; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--beaulab-line); background: var(--beaulab-surface); padding: 5px 11px; color: var(--beaulab-text); text-align: center; font-size: 12px; font-weight: 500; line-height: 18px; white-space: normal; overflow-wrap: anywhere; }
  .question:hover, .qna-back:hover { box-shadow: inset 0 0 0 1px var(--beaulab-accent); background: #fff5f8; }
  .answer-question { margin: 0 0 12px auto; max-width: 86%; border-radius: 8px; background: var(--beaulab-primary); color: #fff; padding: 11px 14px; font-size: 13px; line-height: 1.55; }
  .answer { margin: 0; white-space: pre-wrap; border-radius: 8px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); padding: 14px 15px; color: var(--beaulab-text); font-size: 13px; line-height: 1.72; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .back { min-height: 34px; border: 1px solid var(--beaulab-line); border-radius: 8px; padding: 0 14px; color: var(--beaulab-accent); background: var(--beaulab-surface); font-size: 12px; font-weight: 600; }
  .back:hover { background: #ffeef4; }
  .footer { min-height: 38px; padding: 10px 16px; border-top: 1px solid var(--beaulab-line); background: var(--beaulab-surface); color: var(--beaulab-muted); font-size: 11px; line-height: 1.4; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .center { min-height: 240px; display: grid; place-content: center; gap: 12px; padding: 20px; text-align: center; white-space: pre-line; color: var(--beaulab-muted); font-size: 13px; line-height: 1.6; }
  .spinner { width: 26px; height: 26px; margin: 0 auto; border: 3px solid #ffdbe7; border-top-color: var(--beaulab-accent); border-radius: 50%; animation: spin .8s linear infinite; }
  .empty { margin: 0; padding: 26px 18px; border: 1px dashed var(--beaulab-line); border-radius: 8px; background: rgba(255,255,255,.7); text-align: center; color: var(--beaulab-muted); font-size: 13px; line-height: 1.6; }
  .category { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 600; }
  .category-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .category-count { flex: none; min-width: 22px; padding: 2px 7px; border-radius: 8px; background: #ffeef4; color: var(--beaulab-accent); font-size: 11px; font-weight: 700; text-align: center; }
  .crumb { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; }
  .crumb-back { width: 28px; height: 28px; flex: none; border: 1px solid var(--beaulab-line); border-radius: 8px; background: var(--beaulab-surface); color: var(--beaulab-accent); font-size: 17px; line-height: 1; }
  .crumb-back:hover { background: #ffeef4; }
  .crumb-back:focus-visible { outline: 3px solid #ff8fb5; outline-offset: 3px; }
  .crumb-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 700; color: var(--beaulab-text); }
  .qna-context { margin: 0 0 14px; padding: 12px 14px; border: 1px solid var(--beaulab-line); border-left: 3px solid var(--beaulab-accent); border-radius: 8px; background: #fff5f8; }
  .qna-context-label { display: block; margin-bottom: 6px; color: var(--beaulab-accent); font-size: 10.5px; font-weight: 700; }
  .qna-context-question { margin: 0 0 6px; font-size: 12.5px; font-weight: 700; color: var(--beaulab-text); line-height: 1.5; }
  .qna-context-answer { margin: 0; font-size: 12px; line-height: 1.6; color: var(--beaulab-muted); white-space: pre-wrap; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .log { display: flex; flex-direction: column; gap: 8px; margin: 0 0 14px; }
  .log-empty { margin: 0; padding: 20px 0; text-align: center; color: var(--beaulab-muted); font-size: 12px; }
  .bubble { max-width: 86%; display: flex; flex-direction: column; gap: 3px; padding: 10px 13px; font-size: 13px; line-height: 1.55; }
  .bubble-name { font-size: 11px; font-weight: 700; color: var(--beaulab-accent); }
  .bubble-text { margin: 0; white-space: pre-wrap; word-break: break-word; }
  .bubble-time { font-size: 10px; color: var(--beaulab-muted); align-self: flex-end; }
  .bubble.mine { margin-left: auto; border-radius: 8px; background: var(--beaulab-primary); color: #fff; }
  .bubble.mine .bubble-time { color: rgba(255, 255, 255, .78); }
  .bubble.mine.pending { opacity: .62; }
  .bubble.theirs { margin-right: auto; border-radius: 8px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); color: var(--beaulab-text); }
  .bubble.failed { background: #fdf4f5; border: 1px solid #f0d2d6; color: #8f3742; }
  .bubble.failed .bubble-text { color: #8f3742; }
  .bubble-retry { align-self: flex-end; border: 0; background: transparent; padding: 0; color: #a4404b; font-size: 11px; font-weight: 700; text-decoration: underline; }
  .send { min-height: 38px; flex: none; border: 0; border-radius: 8px; padding: 0 16px; background: var(--beaulab-primary); color: #fff; font-weight: 700; font-size: 12px; }
  .send:disabled { background: #d0d5dd; cursor: not-allowed; }
  .send:focus-visible { outline: 3px solid #ff8fb5; outline-offset: 3px; }
  .composer input:not(:disabled) { background: var(--beaulab-surface); color: var(--beaulab-text); }
  .connect-row { margin-top: 14px; justify-content: flex-end; }
  .connect-cta { display: inline-flex; align-items: center; justify-content: center; min-height: 28px; flex: 0 1 auto; border: 0; border-radius: 999px; padding: 5px 11px; line-height: 18px; background: var(--beaulab-primary); color: #fff; font-weight: 500; font-size: 12px; }
  .connect-cta:disabled { background: #d0d5dd; cursor: not-allowed; }
  .connect-cta:focus-visible, .cancel:focus-visible { outline: 3px solid #ff8fb5; outline-offset: 3px; }
  .notice { margin: 0 0 14px; padding: 13px 15px; border-radius: 8px; background: var(--beaulab-surface); border: 1px solid var(--beaulab-line); font-size: 13px; line-height: 1.65; color: var(--beaulab-text); }
  .notice strong { color: var(--beaulab-accent); }
  .waiting-dots { display: inline-flex; gap: 4px; vertical-align: middle; margin-left: 6px; }
  .waiting-dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--beaulab-accent); animation: pulse 1.2s ease-in-out infinite; }
  .waiting-dots i:nth-child(2) { animation-delay: .2s; }
  .waiting-dots i:nth-child(3) { animation-delay: .4s; }
  .elapsed { margin: 0 0 14px; text-align: center; color: var(--beaulab-muted); font-size: 12px; line-height: 1.5; }
  .cancel { min-height: 34px; border: 1px solid #e6d4d4; border-radius: 8px; padding: 0 14px; color: #a4404b; background: var(--beaulab-surface); font-size: 12px; font-weight: 600; }
  .cancel:hover { background: #fdf4f5; }
  .composer-dock { padding: 12px 16px; background: var(--beaulab-canvas); border-top: 1px solid var(--beaulab-line); }
  .composer-dock:empty { display: none; }
  .composer { display: flex; gap: 8px; align-items: center; }
  .composer input { flex: 1; min-width: 0; min-height: 38px; border: 1px solid var(--beaulab-line); border-radius: 8px; padding: 0 14px; background: #f2f4f7; color: var(--beaulab-muted); font-size: 13px; }
  .composer input:disabled { cursor: not-allowed; }
  .composer-hint { margin: 8px 2px 10px; color: var(--beaulab-muted); font-size: 11px; line-height: 1.5; }
  .composer-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 8px 2px 10px; }
  .composer-foot .composer-hint { margin: 0; min-width: 0; }
  .composer-foot .cancel { flex: none; min-height: 28px; padding: 0 11px; font-size: 11px; }
  .alert { margin: 0 0 14px; padding: 12px 14px; border-radius: 8px; border: 1px solid #f0d2d6; background: #fdf4f5; color: #8f3742; font-size: 13px; line-height: 1.6; }
  @keyframes pulse { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 520px) {
    .root { right: 16px; bottom: 16px; }
    .panel { position: fixed; inset: 12px 12px 84px; width: auto; height: auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    .hours-sheet { animation: none; }
    .launcher { transition: none; }
    .spinner { animation-duration: 1.6s; }
    .waiting-dots i { animation: none; opacity: .7; }
  }
`;
