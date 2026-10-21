"use client";

import { useState } from "react";
import { Button, DataTable, ListBoard, SegmentedTabs, Pagination, notificationInboxColumns } from "@beaulab/ui-admin";
import { HospitalNotificationDetailModal } from "@/components/notification/HospitalNotificationDetailModal";
import {
  useHospitalNotificationList,
  useHospitalNotifications,
} from "@/components/notification/HospitalNotificationProvider";
import { HospitalReadAllButton } from "@/components/notification/HospitalNotifications";
import { hospitalNotificationView, notificationTabs } from "@/lib/notification";

const columns = notificationInboxColumns(hospitalNotificationView);

export default function HospitalNotificationsPageClient() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | "unread">("all");
  const [selected, setSelected] = useState<number | null>(null);
  const { inbox, loading, error, retry } = useHospitalNotificationList(page, status === "unread", true, setPage);
  const { error: mutationError, busy } = useHospitalNotifications();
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
        <div data-slot="list-filter" className="flex min-w-0 items-center justify-end bg-white px-5 py-4">
          <HospitalReadAllButton />
        </div>
        <DataTable
          tableClassName="w-full table-fixed"
          rows={inbox?.rows ?? []}
          columns={columns}
          getRowKey={(row) => row.id}
          loading={loading}
          loadingVariant="spinner"
          error={error || mutationError}
          emptyText="알림이 없습니다."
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
