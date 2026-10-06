"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  Button,
  DataTable,
  InputField,
  Search,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  type DataTableColumn,
} from "@beaulab/ui-admin";
import { useExposureResource } from "@/hooks/common/useExposureResource";
import type { TargetOption, TargetPage } from "@/lib/common/exposure";

type Props = {
  endpoint: string;
  scope?: Record<string, string>;
  type: "CATEGORY" | "HOSPITAL" | "EVENT" | "NOTICE" | "REVIEW" | "VIDEO";
  categoryId?: number;
  value: TargetOption | null;
  disabled?: boolean;
  onChange: (value: TargetOption | null) => void;
  renderImage?: (item: TargetOption) => React.ReactNode;
};

const LABELS = {
  CATEGORY: "기획전",
  HOSPITAL: "병의원",
  EVENT: "이벤트",
  NOTICE: "공지사항",
  REVIEW: "후기",
  VIDEO: "동영상",
};
const PLACEHOLDERS = {
  CATEGORY: "기획전 ID, 기획전명 검색",
  HOSPITAL: "병의원 ID, 병의원명, 사업자등록번호 검색",
  EVENT: "이벤트 ID, 이벤트명, 병의원명 검색",
  NOTICE: "공지사항 ID, 제목 검색",
  REVIEW: "후기 ID, 제목, 병의원명 검색",
  VIDEO: "동영상 ID, 제목, 병의원명 검색",
};

export function ExposureTargetSearch(props: Props) {
  const [open, setOpen] = React.useState(false);
  const label = LABELS[props.type];
  const show = () => {
    if (!props.disabled) setOpen(true);
  };
  return (
    <>
      <div className="relative min-w-0">
        <InputField
          readOnly
          role="button"
          aria-label={`${label} 선택`}
          aria-haspopup="dialog"
          aria-expanded={open && !props.disabled}
          value={props.value?.name ?? ""}
          placeholder={`${label} 검색`}
          disabled={props.disabled}
          className="h-11 cursor-pointer bg-white pr-11 text-sm"
          onClick={show}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              show();
            }
          }}
        />
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-gray-400"
        />
      </div>
      {open && !props.disabled
        ? createPortal(<TargetSearchModal {...props} onClose={() => setOpen(false)} />, document.body)
        : null}
    </>
  );
}

function TargetSearchModal({
  type,
  endpoint,
  scope,
  categoryId,
  value,
  onChange,
  renderImage,
  onClose,
}: Props & { onClose: () => void }) {
  const label = LABELS[type];
  const [input, setInput] = React.useState("");
  const [query, setQuery] = React.useState({ q: "", page: 1 });
  const params = new URLSearchParams({ ...scope, target_type: type, q: query.q, page: String(query.page) });
  if (categoryId) params.set("category_id", String(categoryId));
  const resource = useExposureResource<TargetPage>(`${endpoint}?${params}`);
  const blocked = resource.loading || !!resource.error;
  const select = (item: TargetOption) => {
    if (blocked) return;
    onChange(item);
    onClose();
  };
  const headerClass = "px-3 py-3 text-left text-theme-xs font-semibold text-gray-600";
  const cellClass = "px-3 py-4 align-middle text-theme-sm text-gray-700 [overflow-wrap:anywhere]";
  const columns: DataTableColumn<TargetOption>[] = [
    {
      key: "id",
      header: type === "HOSPITAL" ? "HID" : "ID",
      headerClassName: `${headerClass} w-16 sm:w-20`,
      cellClassName: cellClass,
      render: (item) => item.id,
    },
    {
      key: "name",
      header: label,
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (item) => (
        <div className="flex min-w-0 items-center gap-3">
          {renderImage?.(item)}
          <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere] text-gray-800">{item.name}</span>
        </div>
      ),
    },
    ...(type === "HOSPITAL"
      ? [
          {
            key: "business_number",
            header: "사업자등록번호",
            headerClassName: `${headerClass} w-[30%]`,
            cellClassName: cellClass,
            render: (item: TargetOption) => item.business_number || "-",
          },
        ]
      : ["EVENT", "REVIEW", "VIDEO"].includes(type)
        ? [
            {
              key: "hospital_name",
              header: "병의원",
              headerClassName: `${headerClass} w-[28%]`,
              cellClassName: cellClass,
              render: (item: TargetOption) => item.hospital_name || "-",
            },
          ]
        : []),
  ];
  return (
    <Modal isOpen onClose={onClose} className="mx-4 max-w-3xl" aria-label={`${label} 검색`}>
      <ModalPanel className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <ModalHeader>
          <ModalTitle>{label} 검색</ModalTitle>
        </ModalHeader>
        <ModalBody className="min-h-0 overflow-y-auto overscroll-contain">
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setQuery({ q: input.trim(), page: 1 });
              resource.refresh();
            }}
          >
            <div className="relative min-w-0 flex-1">
              <InputField
                aria-label={`${label} 검색어`}
                placeholder={PLACEHOLDERS[type]}
                value={input}
                maxLength={100}
                className="pl-10"
                onChange={(event) => setInput(event.target.value)}
              />
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400"
              />
            </div>
            <Button type="submit" variant="brand">
              검색
            </Button>
            <Button
              type="button"
              variant="brandOutline"
              onClick={() => {
                setInput("");
                setQuery({ q: "", page: 1 });
                resource.refresh();
              }}
            >
              검색 초기화
            </Button>
          </form>
          <DataTable
            rows={resource.data?.items ?? []}
            meta={resource.data?.meta}
            columns={columns}
            getRowKey={(item) => item.id}
            loading={resource.loading}
            loadingVariant="spinner"
            error={resource.error}
            emptyText="검색 결과가 없습니다."
            tableClassName="w-full table-fixed"
            onRowClick={blocked ? undefined : select}
            getRowClassName={(item) => (value?.id === item.id ? "bg-brand-50 hover:bg-brand-50" : undefined)}
            onGoPage={(page) => setQuery((current) => ({ ...current, page }))}
          />
          {resource.error ? (
            <Button type="button" variant="outline" onClick={resource.refresh}>
              다시 시도
            </Button>
          ) : null}
        </ModalBody>
        <ModalFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            취소
          </Button>
        </ModalFooter>
      </ModalPanel>
    </Modal>
  );
}
