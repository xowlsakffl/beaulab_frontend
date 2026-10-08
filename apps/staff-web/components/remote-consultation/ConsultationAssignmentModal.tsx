"use client";

import React from "react";
import { isApiSuccess } from "@beaulab/types";
import {
  Button,
  CategoryBadgeList,
  DataTable,
  InputField,
  FormCheckbox,
  Modal,
  ModalPanel,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  type DataTableMeta,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { formatBusinessNumberInput } from "@/lib/common/business-number";
import { useListData } from "@/hooks/common/useListData";
import type { Category } from "@/lib/remote-consultation/types";

type Hospital = {
  id: number;
  name: string;
  business_number: string | null;
  categories: Category[];
  can_assign: boolean;
  disabled_reason: string | null;
};

export function ConsultationAssignmentModal({
  consultationId,
  remaining,
  pending,
  onClose,
  onAssign,
}: {
  consultationId: number;
  remaining: number;
  pending: boolean;
  onClose: () => void;
  onAssign: (hospitalIds: number[]) => Promise<void>;
}) {
  const [search, setSearch] = React.useState("");
  const [query, setQuery] = React.useState({ q: "", page: 1 });
  const [selected, setSelected] = React.useState<number[]>([]);
  const toggle = (id: number) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length < remaining
          ? [...current, id]
          : current,
    );
  const fetchRows = React.useCallback(
    async (filters: typeof query, signal: AbortSignal) => {
      const response = await api.get<Hospital[]>(`/remote-consultations/${consultationId}/hospitals`, filters, {
        signal,
      });
      if (!isApiSuccess(response)) throw new Error(response.error.message);
      return { rows: response.data, meta: response.meta as DataTableMeta | null };
    },
    [consultationId],
  );
  const { rows, meta, loading, refreshing, error } = useListData({
    cacheNamespace: `remote-consultation-hospitals:${consultationId}`,
    query,
    fetchRows,
    cacheTtlMs: 0,
    errorMessage: "병의원을 불러오지 못했습니다.",
  });
  return (
    <Modal
      isOpen
      onClose={() => {
        if (!pending) onClose();
      }}
      className="mx-4 w-full max-w-2xl"
      aria-label="직접 배정"
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>직접 배정</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <form
            className="mb-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery({ q: search.trim(), page: 1 });
            }}
          >
            <div className="min-w-0 flex-1">
              <InputField
                aria-label="병의원 검색"
                placeholder="병의원 ID, 병의원명, 사업자번호 검색"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                disabled={pending}
              />
            </div>
            <Button type="submit" variant="brand" className="shrink-0" disabled={pending}>
              검색
            </Button>
          </form>
          <DataTable
            rows={rows}
            meta={meta}
            getRowKey={(row) => row.id}
            loading={loading}
            refreshing={refreshing}
            loadingVariant="spinner"
            error={error}
            emptyText="배정 가능한 병의원이 없습니다."
            onGoPage={(page) => {
              if (!pending) {
                setQuery((current) => ({ ...current, page }));
              }
            }}
            onRowClick={(row) => {
              if (!pending && !refreshing && row.can_assign) toggle(row.id);
            }}
            columns={[
              {
                key: "select",
                header: <span className="sr-only">선택</span>,
                headerClassName: "w-[34px] px-2 py-3",
                cellClassName: "w-[34px] px-2 py-4 align-top",
                render: (row) => (
                  <span onClick={(event) => event.stopPropagation()}>
                    <FormCheckbox
                      ariaLabel={`${row.name} 선택`}
                      checked={selected.includes(row.id)}
                      disabled={
                        !row.can_assign ||
                        pending ||
                        refreshing ||
                        (!selected.includes(row.id) && selected.length >= remaining)
                      }
                      onChange={() => toggle(row.id)}
                      className="size-4"
                    />
                  </span>
                ),
              },
              { key: "id", header: "ID", render: (row) => row.id },
              {
                key: "name",
                header: "병의원",
                render: (row) => (
                  <div>
                    {row.name}
                    {row.disabled_reason && <p className="mt-1 text-xs text-error-500">{row.disabled_reason}</p>}
                  </div>
                ),
              },
              {
                key: "business_number",
                header: "사업자번호",
                cellClassName: "whitespace-nowrap",
                render: (row) => (row.business_number ? formatBusinessNumberInput(row.business_number) : "—"),
              },
              {
                key: "categories",
                header: "진료과목",
                render: (row) => <CategoryBadgeList values={row.categories.map((category) => category.name)} />,
              },
            ]}
          />
        </ModalBody>
        <ModalFooter>
          <span className="mr-auto text-sm text-gray-500">
            선택 {selected.length} / {remaining}
          </span>
          <Button variant="outline" disabled={pending} onClick={onClose}>
            취소
          </Button>
          <Button
            variant="brand"
            disabled={!selected.length || selected.length > remaining || pending || loading || refreshing || !!error}
            onClick={() => {
              if (selected.length) void onAssign(selected);
            }}
          >
            {pending ? "처리 중..." : "배정"}
          </Button>
        </ModalFooter>
      </ModalPanel>
    </Modal>
  );
}
