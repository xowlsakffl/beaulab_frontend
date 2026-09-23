import React from "react";
import { Button } from "@beaulab/ui-admin";

import {
  folderTotalCount,
  type HospitalChatbotQnaFolderNode,
} from "@/lib/hospital-chatbot/qna";

type HospitalChatbotQnaFolderPanelProps = {
  tree: HospitalChatbotQnaFolderNode[];
  selectedId: number | null;
  busy: boolean;
  onSelect: (folderId: number | null) => void;
  onCreate: (parentId: number | null) => void;
  onRename: (folder: HospitalChatbotQnaFolderNode) => void;
  onDelete: (folder: HospitalChatbotQnaFolderNode) => void;
};

/** 2단 폴더 트리. 대분류를 고르면 그 아래 소분류가 함께 보인다. */
export function HospitalChatbotQnaFolderPanel({
  tree,
  selectedId,
  busy,
  onSelect,
  onCreate,
  onRename,
  onDelete,
}: HospitalChatbotQnaFolderPanelProps) {
  const total = React.useMemo(() => tree.reduce((sum, folder) => sum + folderTotalCount(folder), 0), [tree]);

  const row = (folder: HospitalChatbotQnaFolderNode, child: boolean) => (
    <div
      key={folder.id}
      className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${
        child ? "ml-4" : ""
      } ${folder.id === selectedId ? "bg-brand-50 text-brand-700" : "hover:bg-gray-50"}`}
    >
      <button
        type="button"
        className="min-w-0 flex-1 truncate text-left"
        onClick={() => onSelect(folder.id)}
        title={folder.name}
      >
        {folder.name}
        <span className="ml-1.5 text-theme-xs text-gray-400">{folder.qna_count}</span>
      </button>

      {/* 아이콘만 두면 무슨 동작인지 알기 어렵다. 폭이 좁으니 글자를 짧게 쓴다. */}
      {!child ? (
        <button
          type="button"
          disabled={busy}
          className="hidden text-theme-xs text-gray-500 hover:text-brand-600 group-hover:block"
          onClick={() => onCreate(folder.id)}
        >
          하위추가
        </button>
      ) : null}
      <button
        type="button"
        disabled={busy}
        className="hidden text-theme-xs text-gray-500 hover:text-brand-600 group-hover:block"
        onClick={() => onRename(folder)}
      >
        이름
      </button>
      <button
        type="button"
        disabled={busy}
        className="hidden text-theme-xs text-gray-500 hover:text-error-600 group-hover:block"
        onClick={() => onDelete(folder)}
      >
        삭제
      </button>
    </div>
  );

  return (
    <aside className="flex w-[260px] flex-none flex-col gap-2 rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-800">폴더</h3>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => onCreate(null)}>
          대분류 추가
        </Button>
      </div>

      <button
        type="button"
        className={`rounded-lg px-2 py-1.5 text-left text-sm ${
          selectedId === null ? "bg-brand-50 text-brand-700" : "hover:bg-gray-50"
        }`}
        onClick={() => onSelect(null)}
      >
        전체
        <span className="ml-1.5 text-theme-xs text-gray-400">{total}</span>
      </button>

      {tree.length === 0 ? (
        <p className="px-2 py-6 text-center text-theme-xs text-gray-400">
          폴더가 없습니다. 대분류부터 만들어 주세요.
        </p>
      ) : (
        <div className="flex flex-col">
          {tree.map((parent) => (
            <React.Fragment key={parent.id}>
              {row(parent, false)}
              {parent.children.map((child) => row(child, true))}
            </React.Fragment>
          ))}
        </div>
      )}

      <p className="mt-1 px-2 text-theme-xs leading-relaxed text-gray-400">
        폴더는 2단까지 만들 수 있습니다. 하위 폴더나 Q&amp;A가 남아 있으면 삭제되지 않습니다.
      </p>
    </aside>
  );
}
