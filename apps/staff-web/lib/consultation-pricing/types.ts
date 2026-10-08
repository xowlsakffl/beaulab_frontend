export type PricingType = "EVENT" | "REMOTE" | "REAL_MODEL";
export type PricingDivision = "SURGERY" | "TREATMENT" | "PROMOTION";
export type PricingRange = { upper: number | null; price: number };
export type PricingTable = {
  mode: "DEFAULT" | "CUSTOM";
  ranges: PricingRange[] | null;
  fixed_price: number | null;
  effective_at: string | null;
  version_id?: number | null;
};
export type PricingState = {
  key: string;
  server_time: string;
  lock_version: number;
  current: PricingTable;
  default_table: PricingTable | null;
  custom_ranges: PricingRange[] | null;
  pending: (PricingTable & { id: number }) | null;
  pending_table: PricingTable | null;
  categories: { id: number; name: string }[];
};
export type PricingPreview = {
  price: number;
  version_id: number | null;
  mode: "DEFAULT" | "CUSTOM";
  category_name: string;
};
