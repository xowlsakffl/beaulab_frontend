import { describe, expect, it } from "vitest";

import {
  folderDropZone,
  resolveFolderDropInto,
  resolveFolderKeyboardMove,
  resolveFolderMove,
} from "@/lib/hospital-chatbot/folder-drag";
import type { HospitalChatbotQnaFolderNode } from "@/lib/hospital-chatbot/qna";

function folder(
  id: number,
  name: string,
  children: HospitalChatbotQnaFolderNode[] = [],
  parentId: number | null = null,
): HospitalChatbotQnaFolderNode {
  return { id, parent_id: parentId, depth: parentId === null ? 1 : 2, name, sort_order: 0, qna_count: 0, children };
}

/**
 * 가(1) ─ 가입(11), 탈퇴(12)
 * 나(2)
 * 다(3)
 */
function tree(): HospitalChatbotQnaFolderNode[] {
  return [
    folder(1, "가", [folder(11, "가입", [], 1), folder(12, "탈퇴", [], 1)]),
    folder(2, "나"),
    folder(3, "다"),
  ];
}

describe("resolveFolderMove", () => {
  it("아래로 끌어내리면 자기 자신을 뺀 자리로 바꿔 보낸다", () => {
    // 화면의 3번째 틈은 [가, 나, 다]에서 나·다 사이. '가'를 빼고 세면 1번이다.
    expect(resolveFolderMove(tree(), 1, { parentId: null, index: 2 })).toEqual({ parentId: null, position: 1 });
  });

  it("위로 끌어올릴 때는 자리를 그대로 쓴다", () => {
    expect(resolveFolderMove(tree(), 3, { parentId: null, index: 0 })).toEqual({ parentId: null, position: 0 });
  });

  it("제자리에 놓으면 아무것도 보내지 않는다", () => {
    // 자기 바로 앞 틈과 바로 뒤 틈은 둘 다 지금 자리다.
    expect(resolveFolderMove(tree(), 2, { parentId: null, index: 1 })).toBeNull();
    expect(resolveFolderMove(tree(), 2, { parentId: null, index: 2 })).toBeNull();
  });

  it("다른 대분류 아래로 넣을 수 있다", () => {
    expect(resolveFolderMove(tree(), 2, { parentId: 1, index: 1 })).toEqual({ parentId: 1, position: 1 });
  });

  it("자기 자신 안으로는 못 들어간다", () => {
    expect(resolveFolderMove(tree(), 1, { parentId: 1, index: 0 })).toBeNull();
  });

  it("하위 폴더를 가진 폴더는 소분류가 될 수 없다", () => {
    // 손자가 3단이 된다. 서버도 같은 이유로 막는다.
    expect(resolveFolderMove(tree(), 1, { parentId: 2, index: 0 })).toBeNull();
  });

  it("소분류를 대분류로 꺼낼 수 있다", () => {
    expect(resolveFolderMove(tree(), 11, { parentId: null, index: 3 })).toEqual({ parentId: null, position: 3 });
  });

  it("형제 수를 넘는 자리는 끝으로 접는다", () => {
    expect(resolveFolderMove(tree(), 11, { parentId: null, index: 99 })).toEqual({ parentId: null, position: 3 });
  });

  it("트리에 없는 폴더는 무시한다", () => {
    expect(resolveFolderMove(tree(), 404, { parentId: null, index: 0 })).toBeNull();
  });
});

describe("resolveFolderDropInto", () => {
  it("폴더 줄 위에 놓으면 그 폴더의 마지막 자리로 들어간다", () => {
    expect(resolveFolderDropInto(tree(), 2, 1)).toEqual({ parentId: 1, position: 2 });
  });

  it("이미 그 폴더의 마지막이면 움직이지 않는다", () => {
    expect(resolveFolderDropInto(tree(), 12, 1)).toBeNull();
  });

  it("소분류 줄은 받을 수 없다", () => {
    expect(resolveFolderDropInto(tree(), 2, 11)).toBeNull();
  });
});

describe("resolveFolderKeyboardMove", () => {
  it("같은 부모 안에서 한 칸씩 움직인다", () => {
    expect(resolveFolderKeyboardMove(tree(), 2, "up")).toEqual({ parentId: null, position: 0 });
    expect(resolveFolderKeyboardMove(tree(), 2, "down")).toEqual({ parentId: null, position: 2 });
    expect(resolveFolderKeyboardMove(tree(), 12, "up")).toEqual({ parentId: 1, position: 0 });
  });

  it("끝에서는 더 가지 않는다", () => {
    expect(resolveFolderKeyboardMove(tree(), 1, "up")).toBeNull();
    expect(resolveFolderKeyboardMove(tree(), 3, "down")).toBeNull();
  });

  it("오른쪽은 바로 위 형제의 하위로 들어간다", () => {
    expect(resolveFolderKeyboardMove(tree(), 2, "right")).toEqual({ parentId: 1, position: 2 });
    // 맨 위는 받아 줄 형제가 없다.
    expect(resolveFolderKeyboardMove(tree(), 1, "right")).toBeNull();
    // 이미 소분류면 더 들어갈 곳이 없다.
    expect(resolveFolderKeyboardMove(tree(), 12, "right")).toBeNull();
  });

  it("왼쪽은 원래 부모 바로 다음 자리로 빠져나온다", () => {
    expect(resolveFolderKeyboardMove(tree(), 11, "left")).toEqual({ parentId: null, position: 1 });
    // 대분류는 더 나갈 곳이 없다.
    expect(resolveFolderKeyboardMove(tree(), 2, "left")).toBeNull();
  });

  it("하위 폴더를 가진 폴더는 오른쪽으로 못 간다", () => {
    const withTwoParents = [folder(1, "가"), folder(2, "나", [folder(21, "하위", [], 2)])];
    expect(resolveFolderKeyboardMove(withTwoParents, 2, "right")).toBeNull();
  });
});

describe("folderDropZone", () => {
  it("대분류는 가장자리 30%씩을 사이 넣기로 내준다", () => {
    expect(folderDropZone(0, 40, true)).toBe("before");
    expect(folderDropZone(11, 40, true)).toBe("before");
    expect(folderDropZone(12, 40, true)).toBe("into");
    expect(folderDropZone(28, 40, true)).toBe("into");
    expect(folderDropZone(29, 40, true)).toBe("after");
    expect(folderDropZone(40, 40, true)).toBe("after");
  });

  it("소분류는 더 깊어질 수 없으니 절반씩 앞뒤로 나눈다", () => {
    expect(folderDropZone(19, 40, false)).toBe("before");
    expect(folderDropZone(21, 40, false)).toBe("after");
  });

  it("줄 바깥으로 나간 값과 높이 0을 견딘다", () => {
    // 레이아웃을 못 읽는 순간에도 무엇이든 골라야 한다. 던지면 드롭이 통째로 죽는다.
    expect(folderDropZone(-50, 40, true)).toBe("before");
    expect(folderDropZone(999, 40, true)).toBe("after");
    expect(folderDropZone(0, 0, true)).toBe("into");
    expect(folderDropZone(0, 0, false)).toBe("before");
  });
});
