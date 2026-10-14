import { getStaffPermissionMenus } from "@/components/common/sidebar-menu";
import type { PermissionItem } from "@/lib/account-staff/types";
import { HOSPITAL_WALLET_PERMISSIONS as WALLET } from "@/lib/hospital-wallet/permissions";

const detailMenuScopes: Record<string, string> = {
  "beaulab.hospital_status_request": "beaulab.hospital",
  "beaulab.hospital_account_invitation": "beaulab.hospital",
  "beaulab.hospital_account_password_reset": "beaulab.hospital",
};

function permissionScope(name: string) {
  return name.slice(0, name.lastIndexOf("."));
}

const separateMenuScopes = ["beaulab.hospital_wallet", "beaulab.hospital_event_ad", "beaulab.video", "beaulab.user"];
const menuReadPermissions: Record<string, string> = {
  [WALLET.dashboardShow]: WALLET.dashboardShow,
  [WALLET.historyShow]: WALLET.historyShow,
  [WALLET.refundDocumentShow]: WALLET.historyShow,
  [WALLET.refundProcess]: WALLET.historyShow,
  "beaulab.hospital_event_ad.calendar_show": "beaulab.hospital_event_ad.calendar_show",
  "beaulab.video.consent_show": "beaulab.video.consent_show",
  "beaulab.user.statistics_show": "beaulab.user.statistics_show",
};

export function isVisibleStaffPermission(item: PermissionItem) {
  return (
    item.name !== "common.access" &&
    !["common.profile", "beaulab.hashtag", "beaulab.agency", "beaulab.faq", "beaulab.reported_video"].includes(
      permissionScope(item.name),
    )
  );
}

export function buildStaffPermissionCatalog(catalog: PermissionItem[]): PermissionItem[] {
  const navigation = getStaffPermissionMenus();
  const navigationItems = navigation.flatMap((group) => group.items);
  const scopes = new Map<string, { group: string; menus: string[]; order: number }>();
  for (const group of navigation) {
    for (const item of group.items) {
      for (const permission of item.permissions) {
        if (!permission.startsWith("beaulab.")) continue;
        const scope = permissionScope(permission);
        const existing = scopes.get(scope);
        if (!existing) {
          scopes.set(scope, { group: group.name, menus: [item.name], order: scopes.size });
        } else if (existing.group === group.name && !existing.menus.includes(item.name)) {
          // 여러 화면이 같은 권한을 공유하면 체크박스를 복제하지 않는다.
          existing.menus.push(item.name);
        }
      }
    }
  }
  const groups = [...new Set(navigation.map((group) => group.name)), "공통 기능", "기타 기능"];
  return catalog
    .filter(isVisibleStaffPermission)
    .map((item) => {
      const scope = permissionScope(item.name);
      const menu = scopes.get(scope);
      const parent = scopes.get(detailMenuScopes[scope]);
      const isCommon = item.name.startsWith("common.");
      const separateMenuPermission = menuReadPermissions[item.name] ?? `${scope}.show`;
      const separateMenus = separateMenuScopes.includes(scope)
        ? navigationItems.filter((item) => item.permissions.some((permission) => permissionScope(permission) === scope))
        : [];
      const separateMenuIndex = separateMenus.findIndex((item) => item.permissions.includes(separateMenuPermission));
      return {
        ...item,
        group: menu?.group ?? parent?.group ?? (isCommon ? "공통 기능" : "기타 기능"),
        menu:
          separateMenus[separateMenuIndex]?.name ??
          menu?.menus.join(" · ") ??
          (parent || isCommon ? item.menu : `${item.group} · ${item.menu}`),
        order: (menu?.order ?? parent?.order ?? scopes.size) + Math.max(0, separateMenuIndex) / 10,
      };
    })
    .sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.order - b.order)
    .map(({ name, group, menu, action }) => ({ name, group, menu, action }));
}
