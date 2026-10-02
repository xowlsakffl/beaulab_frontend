export type HospitalChatbotMacro = { shortcut: string; content: string };
export type HospitalChatbotMessageSettings = {
  welcome_message: string;
  connection_message: string;
  macros: HospitalChatbotMacro[];
};

export const MESSAGE_SETTINGS_ENDPOINT = "/hospital-chatbot/message-settings";

export function validateMessageSettings(value: HospitalChatbotMessageSettings): string | null {
  if (!value.welcome_message.trim() || value.welcome_message.length > 2000)
    return "챗봇 첫 안내는 1~2,000자로 입력해 주세요.";
  if (!value.connection_message.trim() || value.connection_message.length > 1000)
    return "상담 연결 인사는 1~1,000자로 입력해 주세요.";
  if (value.macros.length > 50) return "매크로는 최대 50개까지 등록할 수 있습니다.";
  const names = new Set<string>();
  for (const macro of value.macros) {
    if (!/^[가-힣a-zA-Z0-9_-]{1,30}$/.test(macro.shortcut))
      return "명령어는 한글, 영문, 숫자, 밑줄, 하이픈으로 30자 이내로 입력해 주세요.";
    const key = macro.shortcut.toLowerCase();
    if (names.has(key)) return `#${macro.shortcut} 명령어가 중복되었습니다.`;
    names.add(key);
    if (!macro.content.trim() || macro.content.length > 2000) return "매크로 내용은 1~2,000자로 입력해 주세요.";
  }
  return null;
}

export function macroTokenAt(draft: string, caret: number) {
  const match = /(?:^|\s)#([가-힣a-zA-Z0-9_-]*)$/.exec(draft.slice(0, caret));
  if (!match) return null;
  return { start: caret - match[1].length - 1, end: caret, query: match[1].toLowerCase() };
}

export function insertMacro(draft: string, content: string, token: ReturnType<typeof macroTokenAt>) {
  return token ? draft.slice(0, token.start) + content + draft.slice(token.end) : draft + (draft ? "\n" : "") + content;
}
