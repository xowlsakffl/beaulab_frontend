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
  topic_ids: number[];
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
  topics: CategoryTopic[];
  can_manage: boolean;
  can_status: boolean;
};

export type CategoryMutation = {
  operation: "create" | "update" | "delete" | "reorder" | "move";
  id?: number;
  parent_id?: number | null;
  group_code?: string | null;
  name?: string;
  status?: "ACTIVE" | "INACTIVE";
  ids?: number[];
  confirm_move?: boolean;
};

export type CategoryTopic = {
  id: number;
  code: string;
  name: string;
  group_code: string | null;
  sort_order: number;
  is_menu_visible: boolean;
  category_ids?: number[];
  included_category_ids?: number[];
};
