import type { EventAdPlacementGroupKey } from "./form";

export type AdPricingRow = {
  placement: string;
  label: string;
  price: number;
  updated_at: string | null;
};

export type AdPricingState = {
  group: EventAdPlacementGroupKey;
  lock_version: number;
  current_version_id: number | null;
  server_time: string;
  rows: AdPricingRow[];
  pending: { id: number; effective_at: string; rows: AdPricingRow[] } | null;
};
