"use client";

import { useState } from "react";
import {
  Button,
  DataTable,
  ListBoard,
  SegmentedTabs,
  Pagination,
  NotificationListFilters,
  notificationInboxColumns,
  type NotificationListFilterValue,
} from "@beaulab/ui-admin";
import { HospitalNotificationDetailModal } from "@/components/notification/HospitalNotificationDetailModal";
import {
  useHospitalNotificationList,
  useHospitalNotifications,
} from "@/components/notification/HospitalNotificationProvider";
import { HospitalReadAllButton } from "@/components/notification/HospitalNotifications";
import { hospitalNotificationView, notificationTabs } from "@/lib/notification";

const EMPTY_FILTERS: NotificationListFilterValue = { from: "", to: "", type: "" };
const TYPES = [
  { type: "initial", label: "병의원 검수" },
  { type: "change", label: "병의원 정보 변경" },
];
const columns = notificationInboxColumns(hospitalNotificationView);

export default function HospitalNotificationsPageClient() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | "unread">("all");
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState<number | null>(null);
  const { inbox, loading, error, retry } = useHospitalNotificationList(
    page,
    status === "unread",
    true,
    setPage,
    filters,
  );
  const { error: mutationError, busy } = useHospitalNotifications();
  const apply = (value: NotificationListFilterValue) => {
    setDraft(value);
    if (value.from && value.to && value.from > value.to) return;
    setFilters(value);
    setPage(1);
  };
  return (
    <section className="hospital-notification-list min-w-0 space-y-4" aria-label="전체 알림">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          variant="brand"
          size="lg"
          className="w-max"
          items={notificationTabs}
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>
      <ListBoard>
        <NotificationListFilters
          draft={draft}
          types={TYPES}
          onChange={apply}
          onReset={() => apply(EMPTY_FILTERS)}
          actions={<HospitalReadAllButton />}
        />
        <DataTable
          tableClassName="w-full table-fixed"
          rows={inbox?.rows ?? []}
          columns={columns}
          getRowKey={(row) => row.id}
          loading={loading}
          loadingVariant="spinner"
          error={error || mutationError}
          emptyText="조건에 맞는 알림이 없습니다."
          onRowClick={(row) => setSelected(row.id)}
          isRowClickable={() => !loading && !busy}
          getRowClassName={(row) => (row.read_at ? undefined : "bg-brand-50/30")}
          footerCenter={
            <Pagination
              currentPage={page}
              totalPages={Math.max(1, inbox?.meta.last_page ?? 1)}
              onPageChange={setPage}
              disabled={loading || busy}
            />
          }
        />
        {error && (
          <div className="p-4">
            <Button variant="outline" size="filter" onClick={retry}>
              다시 시도
            </Button>
          </div>
        )}
      </ListBoard>
      {selected !== null && <HospitalNotificationDetailModal id={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
