export type CategoryUsageState = {
  display_name: string | null;
  name: string;
  full_path: string;
  enabled: boolean;
  visible: boolean;
  own_enabled: boolean;
  own_visible: boolean;
  parent_enabled: boolean;
  parent_visible: boolean;
  eligible: boolean;
  sort_order: number;
  inherited: boolean;
};

export type ManagedCategory = {
  id: number;
  parent_id: number | null;
  depth: number;
  name: string;
  code: string;
  full_path: string;
  group_code: string | null;
  sort_order: number;
  status: "ACTIVE" | "INACTIVE";
  is_menu_visible: boolean;
  assignment_count: number;
  active: boolean;
  menu: boolean;
  usages: Record<string, CategoryUsageState>;
};

export type CategoryManagementState = {
  version: string;
  rows: ManagedCategory[];
  usages: { value: string; label: string; groups: string[] }[];
  can_manage: boolean;
  can_status: boolean;
};

export type CategoryMutation = {
  operation: "create" | "update" | "delete" | "reorder" | "usage" | "label";
  id?: number;
  parent_id?: number | null;
  group_code?: string | null;
  name?: string;
  display_name?: string | null;
  confirm_global?: boolean;
  status?: "ACTIVE" | "INACTIVE";
  usage?: string;
  usages?: string[];
  enabled?: boolean;
  visible?: boolean;
  ids?: number[];
};
