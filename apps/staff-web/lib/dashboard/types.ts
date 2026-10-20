import type { NotificationTarget } from "@/lib/notification/types";

export type DashboardTask = {
  key: string;
  id: number;
  label: string;
  title: string;
  status: string;
  created_at: string | null;
  href: string;
  notification_target?: NotificationTarget;
};

export type DashboardTaskGroup = {
  key: string;
  label: string;
  pending: number;
  reviewing: number;
  href: string | null;
  rows: DashboardTask[];
};

export type DashboardWork = {
  as_of: string;
  reviews: DashboardTaskGroup[];
  reports: DashboardTaskGroup[];
  status_requests: DashboardTaskGroup | null;
  consultations: {
    waiting: number;
    connected_mine: number;
    unread_mine: number;
    oldest_requested_at: string | null;
    rows: {
      id: number;
      hospital_name: string;
      status: "WAITING" | "CONNECTED";
      requested_at: string;
      message: string;
      href: string;
    }[];
  } | null;
};

export type DashboardMetric = {
  key: "events" | "remote" | "models" | "members";
  label: string;
  total: number;
  values: number[];
  href: string;
};

export type DashboardMetrics = {
  as_of: string;
  start_date: string;
  end_date: string;
  dates: string[];
  metrics: DashboardMetric[];
  wallet: {
    href: string | null;
    rows: {
      key: "PAID" | "SERVICE";
      label: string;
      credit: number;
      usage: number;
      returned: number;
      adjustment: number;
    }[];
  } | null;
};

export type DashboardWallet = Pick<DashboardMetrics, "as_of" | "start_date" | "end_date" | "wallet">;
