"use client";

import React from "react";
import {
  Button,
  DataTable,
  InputField,
  Modal,
  ModalBody,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Search,
} from "@beaulab/ui-admin";
import { useBannerResource } from "@/hooks/banner-exposure/useBannerResource";
import { BANNER_API, type TargetOption, type TargetPage } from "@/lib/banner-exposure/types";

export function BannerTargetPicker({
  type,
  categoryId,
  onSelect,
  onClose,
}: {
  type: "CATEGORY" | "HOSPITAL" | "EVENT" | "NOTICE";
  categoryId?: number | null;
  onSelect: (value: TargetOption) => void;
  onClose: () => void;
}) {
  const [input, setInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const params = new URLSearchParams({ target_type: type, q: search, page: String(page) });
  if (categoryId) params.set("category_id", String(categoryId));
  const resource = useBannerResource<TargetPage>(`${BANNER_API}/targets?${params}`);
  const title =
    type === "CATEGORY" ? "기획전" : type === "HOSPITAL" ? "병의원" : type === "NOTICE" ? "공지사항" : "이벤트";
  return (
    <Modal isOpen onClose={onClose} className="max-w-2xl">
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>{title} 검색</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <div
            className="mb-4 flex items-center gap-2"
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              event.stopPropagation();
              setSearch(input.trim());
              setPage(1);
            }}
          >
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-gray-400" />
              <InputField
                className="pl-9"
                value={input}
                placeholder={`ID, ${title} 검색`}
                maxLength={100}
                onChange={(event) => setInput(event.target.value)}
                aria-label={`${title} 검색어`}
              />
            </div>
            <Button
              type="button"
              variant="brand"
              onClick={() => {
                setSearch(input.trim());
                setPage(1);
              }}
            >
              검색
            </Button>
          </div>
          <DataTable
            columns={[
              {
                key: "id",
                header: "ID",
                cellClassName: "px-5 py-4 text-sm text-gray-600",
                render: (row: TargetOption) => row.id,
              },
              {
                key: "name",
                header: title,
                cellClassName: "max-w-[320px] px-5 py-4 text-sm text-gray-800",
                render: (row: TargetOption) => <span className="line-clamp-2">{row.name}</span>,
              },
              ...(type === "EVENT"
                ? [
                    {
                      key: "hospital",
                      header: "병의원",
                      cellClassName: "px-5 py-4 text-sm text-gray-600",
                      render: (row: TargetOption) => row.hospital_name ?? "-",
                    },
                  ]
                : []),
            ]}
            rows={resource.data?.items ?? []}
            getRowKey={(row) => row.id}
            loading={resource.loading}
            loadingVariant="spinner"
            error={resource.error}
            meta={resource.data?.meta}
            onGoPage={setPage}
            onRowClick={onSelect}
            emptyText="검색 결과가 없습니다."
          />
        </ModalBody>
      </ModalPanel>
    </Modal>
  );
}
