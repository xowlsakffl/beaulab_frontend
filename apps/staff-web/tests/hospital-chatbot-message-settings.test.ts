import { describe, expect, it } from "vitest";
import { insertMacro, macroTokenAt, validateMessageSettings } from "@/lib/hospital-chatbot/message-settings";

describe("상담 매크로", () => {
  it("커서 앞의 명령어만 교체하고 앞뒤 본문을 보존한다", () => {
    const draft = "안녕하세요 #확인 다음 내용";
    const caret = draft.indexOf(" 다음");
    expect(insertMacro(draft, "확인하겠습니다.", macroTokenAt(draft, caret))).toBe(
      "안녕하세요 확인하겠습니다. 다음 내용",
    );
    expect(macroTokenAt("본문#확인", 5)).toBeNull();
    expect(macroTokenAt("#", 1)?.query).toBe("");
  });
  it("명령어 중복과 빈 문구는 거부하고 상담원명 반복 삽입은 허용한다", () => {
    const valid = {
      welcome_message: "환영합니다.",
      connection_message: "{상담원명}입니다.",
      macros: [{ shortcut: "확인", content: "확인합니다." }],
    };
    expect(validateMessageSettings(valid)).toBeNull();
    expect(validateMessageSettings({ ...valid, macros: [] })).toBeNull();
    expect(validateMessageSettings({ ...valid, macros: [...valid.macros, ...valid.macros] })).toContain("중복");
    expect(validateMessageSettings({ ...valid, welcome_message: " " })).not.toBeNull();
    expect(validateMessageSettings({ ...valid, connection_message: "{상담원명}{상담원명}" })).toBeNull();
  });
});
