/**
 * SDK는 Shadow DOM 안에서 돈다. 바깥 CSS가 들어오지 않으므로 Tailwind를 쓸 수 없고,
 * 번들러 없이 tsc만으로 빌드하므로 CSS 파일도 import할 수 없다. 그래서 문자열로 둔다.
 * 이 격리가 병원 사이트의 스타일을 깨지 않는 근거이기도 하다(PRD HFE-02).
 */
export const SDK_STYLES = `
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
  .composer-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 8px 2px 10px; }
  .composer-foot .composer-hint { margin: 0; min-width: 0; }
  .composer-foot .cancel { flex: none; min-height: 28px; padding: 0 11px; font-size: 11px; }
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
