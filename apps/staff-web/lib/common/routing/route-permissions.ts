import { HOSPITAL_WALLET_PERMISSIONS } from "@/lib/hospital-wallet/permissions";
import { PROMOTION_PERMISSIONS } from "@/lib/hospital-promotion/types";

export type RoutePermissionRule = {
  path: string;
  requiredPermissions: string[];
  allPermissions?: string[];
};

export function canAccessRoute(permissions: readonly string[], rule: RoutePermissionRule | null): boolean {
  return Boolean(
    rule &&
    (rule.requiredPermissions.length === 0 ||
      rule.requiredPermissions.some((permission) => permissions.includes(permission))) &&
    (rule.allPermissions ?? []).every((permission) => permissions.includes(permission)),
  );
}

export const STATIC_ADMIN_ROUTE_PERMISSIONS = {
  // 명시적으로 등록한 빈 배열은 정상 직원 로그인만 요구한다. 미등록 경로는 차단한다.
  "/notifications": [],
  "/access-denied": [],
  "/admin-settings/profile": [],
  "/admin-settings/security": ["beaulab.staff_security.manage"],
  "/developer-settings": ["beaulab.developer_setting.manage"],
  "/admin-settings/harmful-words": ["beaulab.harmful_word.show", "beaulab.harmful_word.manage"],
  "/admin-settings/nicknames": ["beaulab.nickname.show", "beaulab.nickname.manage"],
  "/admin-settings/staff": ["beaulab.staff.show"],
  "/admin-settings/staff/create": ["beaulab.staff.create"],
  "/admin-settings/staff/[id]/edit": ["beaulab.staff.show"],
  "/admin-settings/db-pricing": ["beaulab.db_pricing.manage"],
  "/admin-settings/ad-pricing": ["beaulab.ad_pricing.manage"],
  "/admin-settings/event-display-positions": ["beaulab.event_exposure.show"],
  "/hospital-chatbot/statistics": ["beaulab.hospital_chatbot_statistics.show"],
  "/hospital-chatbot/consultations": ["beaulab.hospital_chatbot_consultation.show"],
  "/hospital-chatbot/qnas": ["beaulab.hospital_chatbot_qna.show"],
  "/hospital-chatbot/operating-hours": ["beaulab.hospital_chatbot_operation.show"],
  "/hospital-dashboard/dashboard": ["common.dashboard.show"],
  "/user-manage/users": ["beaulab.user.show"],
  "/user-manage/statistics": ["beaulab.user.statistics_show"],
  "/hospital-manage/hospitals": ["beaulab.hospital.show"],
  "/hospital-manage/doctors": ["beaulab.doctor.show"],
  "/hospital-manage/hospital-entries": ["beaulab.hospital_entry.show"],
  "/wallet-manage/deposits": [HOSPITAL_WALLET_PERMISSIONS.dashboardShow],
  "/wallet-manage/hospitals": [HOSPITAL_WALLET_PERMISSIONS.show],
  "/wallet-manage/history": [HOSPITAL_WALLET_PERMISSIONS.historyShow],
  "/customer-db-manage/events": ["beaulab.hospital_event_db.show"],
  "/customer-db-manage/consultations": ["beaulab.remote_consultation.show"],
  "/customer-db-manage/real-models": ["beaulab.hospital_event_real_model_db.show"],
  "/ads-manage/events": ["beaulab.hospital_event.show"],
  "/ads-manage/event-ads": ["beaulab.hospital_event_ad.show"],
  "/ads-manage/calendar": ["beaulab.hospital_event_ad.calendar_show"],
  "/ads-manage/products": ["beaulab.hospital_event_ad.show"],
  "/video-manage/videos": ["beaulab.video.show"],
  "/video-manage/consents": ["beaulab.video.consent_show"],
  "/post-manage/surgery-reviews": ["beaulab.hospital_review.show"],
  "/post-manage/treatment-reviews": ["beaulab.hospital_review.show"],
  "/post-manage/hospital-evaluations": ["beaulab.hospital_evaluation.show"],
  "/post-manage/talks": ["beaulab.talk.show"],
  "/reported-post-manage/surgery-reviews": ["beaulab.reported_hospital_review.show"],
  "/reported-post-manage/treatment-reviews": ["beaulab.reported_hospital_review.show"],
  "/reported-post-manage/hospital-evaluations": ["beaulab.reported_hospital_evaluation.show"],
  "/reported-post-manage/talks": ["beaulab.reported_talk.show"],
  "/reported-post-manage/chats": ["beaulab.reported_chat_message.show"],
  "/notice-manage/notices": ["beaulab.notice.show"],
  "/notice-manage/hospital-notices": ["beaulab.notice.show"],
  "/notice-manage/inquiries": ["beaulab.notice.show"],
  "/content-manage/banners": ["beaulab.banner_exposure.show"],
  "/content-manage/other-exposures": ["beaulab.other_exposure.show"],
  "/content-manage/exhibitions": ["beaulab.category.manage"],
  "/content-manage/videos": ["beaulab.video_exposure.show"],
  "/content-manage/reviews": ["beaulab.review_exposure.show"],
  "/content-manage/popups": ["beaulab.notice.show"],
  "/content-manage/hashtags": ["beaulab.hashtag.manage"],
  "/content-manage/top-titles": ["beaulab.category.manage"],
  "/statistics-manage/statistics": ["common.dashboard.show"],
  "/promotion-manage/hospitals": [PROMOTION_PERMISSIONS.show],
  "/promotion-manage/users": ["beaulab.user.show"],
  "/category-hashtag-manage/categories": ["beaulab.category.manage", "beaulab.category.status_update"],
  "/category-hashtag-manage/hashtags": ["beaulab.hashtag.manage"],
  "/beauty-dashboard/dashboard": ["beaulab.beauty.show"],
  "/beauty-shop-manage/beauties": ["beaulab.beauty.show"],
  "/beauty-shop-manage/experts": ["beaulab.expert.show"],
  "/beauty-promotion-manage/beauties": ["beaulab.beauty.show"],
  "/beauty-customer-db-manage/real-models": ["beaulab.beauty.show"],
  "/beauty-ads-manage/events": ["beaulab.beauty.show"],
  "/beauty-ads-manage/products": ["beaulab.beauty.show"],
  "/beauty-ads-manage/calendar": ["beaulab.beauty.show"],
  "/beauty-wallet-manage/beauties": ["beaulab.beauty.show"],
  "/beauty-wallet-manage/usages": ["beaulab.beauty.show"],
  "/beauty-post-manage/beauty-reviews": ["beaulab.beauty.show"],
  "/beauty-post-manage/beauty-posts": ["beaulab.beauty.show"],
  "/beauty-post-manage/talks": ["beaulab.beauty.show"],
  "/beauty-reported-content-manage/posts": ["beaulab.beauty.show"],
  "/beauty-reported-content-manage/comments": ["beaulab.beauty.show"],
  "/beauty-notice-manage/notices": ["beaulab.notice.show"],
  "/beauty-notice-manage/inquiries": ["beaulab.notice.show"],
} as const;

export type StaticAdminRoutePath = keyof typeof STATIC_ADMIN_ROUTE_PERMISSIONS;

const STATIC_ADMIN_ROUTE_PERMISSION_RULES: RoutePermissionRule[] = Object.entries(STATIC_ADMIN_ROUTE_PERMISSIONS).map(
  ([path, requiredPermissions]) => ({
    path,
    requiredPermissions: [...requiredPermissions],
    ...(path === "/admin-settings/staff/create" ? { allPermissions: ["beaulab.staff.permissions_manage"] } : {}),
  }),
);

export function getStaticRoutePermissions(path: StaticAdminRoutePath): string[] {
  return [...STATIC_ADMIN_ROUTE_PERMISSIONS[path]];
}

export const ADMIN_ROUTE_PERMISSION_RULES: RoutePermissionRule[] = [
  { path: "/content-manage/banners/new", requiredPermissions: ["beaulab.banner_exposure.create"] },
  { path: "/content-manage/banners/[id]", requiredPermissions: ["beaulab.banner_exposure.show"] },
  {
    path: "/content-manage/banners/[id]/edit",
    requiredPermissions: ["beaulab.banner_exposure.update"],
    allPermissions: ["beaulab.banner_exposure.show"],
  },
  { path: "/promotion-manage/hospitals/new", requiredPermissions: [PROMOTION_PERMISSIONS.create] },
  { path: "/promotion-manage/hospitals/[id]", requiredPermissions: [PROMOTION_PERMISSIONS.show] },
  {
    path: "/promotion-manage/hospitals/[id]/edit",
    requiredPermissions: [PROMOTION_PERMISSIONS.update],
    allPermissions: [PROMOTION_PERMISSIONS.show],
  },
  { path: "/hospital-chatbot/consultations/[id]", requiredPermissions: ["beaulab.hospital_chatbot_consultation.show"] },
  { path: "/user-manage/users/[id]", requiredPermissions: ["beaulab.user.show"] },
  { path: "/hospital-manage/hospitals/[id]", requiredPermissions: ["beaulab.hospital.show"] },
  {
    path: "/hospital-manage/hospitals/[id]/edit",
    requiredPermissions: ["beaulab.hospital.update"],
    allPermissions: ["beaulab.hospital.show"],
  },
  { path: "/hospital-manage/hospitals/new", requiredPermissions: ["beaulab.hospital.create"] },
  { path: "/hospital-manage/doctors/[id]", requiredPermissions: ["beaulab.doctor.show"] },
  {
    path: "/hospital-manage/doctors/[id]/edit",
    requiredPermissions: ["beaulab.doctor.update"],
    allPermissions: ["beaulab.doctor.show"],
  },
  { path: "/hospital-manage/doctors/new", requiredPermissions: ["beaulab.doctor.create"] },
  { path: "/hospital-manage/hospital-entries/[id]", requiredPermissions: ["beaulab.hospital_entry.show"] },
  {
    path: "/hospital-manage/hospital-entries/[id]/edit",
    requiredPermissions: ["beaulab.hospital_entry.update"],
    allPermissions: ["beaulab.hospital_entry.show"],
  },
  { path: "/video-manage/videos/[id]", requiredPermissions: ["beaulab.video.show"] },
  {
    path: "/video-manage/videos/[id]/edit",
    requiredPermissions: ["beaulab.video.update"],
    allPermissions: ["beaulab.video.show"],
  },
  { path: "/video-manage/videos/new", requiredPermissions: ["beaulab.video.create"] },
  { path: "/ads-manage/events/[id]", requiredPermissions: ["beaulab.hospital_event.show"] },
  {
    path: "/ads-manage/events/[id]/edit",
    requiredPermissions: ["beaulab.hospital_event.update"],
    allPermissions: ["beaulab.hospital_event.show"],
  },
  { path: "/ads-manage/events/new", requiredPermissions: ["beaulab.hospital_event.create"] },
  { path: "/ads-manage/event-ads/[id]", requiredPermissions: ["beaulab.hospital_event_ad.show"] },
  {
    path: "/ads-manage/event-ads/[id]/edit",
    requiredPermissions: ["beaulab.hospital_event_ad.update"],
    allPermissions: ["beaulab.hospital_event_ad.show"],
  },
  { path: "/ads-manage/event-ads/new", requiredPermissions: ["beaulab.hospital_event_ad.create"] },
  { path: "/customer-db-manage/real-models/[id]", requiredPermissions: ["beaulab.hospital_event_real_model_db.show"] },
  { path: "/post-manage/surgery-reviews/[id]", requiredPermissions: ["beaulab.hospital_review.show"] },
  { path: "/post-manage/treatment-reviews/[id]", requiredPermissions: ["beaulab.hospital_review.show"] },
  { path: "/post-manage/hospital-evaluations/[id]", requiredPermissions: ["beaulab.hospital_evaluation.show"] },
  { path: "/post-manage/talks/[id]", requiredPermissions: ["beaulab.talk.show"] },
  {
    path: "/reported-post-manage/surgery-reviews/[id]",
    requiredPermissions: ["beaulab.reported_hospital_review.show"],
  },
  {
    path: "/reported-post-manage/treatment-reviews/[id]",
    requiredPermissions: ["beaulab.reported_hospital_review.show"],
  },
  {
    path: "/reported-post-manage/hospital-evaluations/[id]",
    requiredPermissions: ["beaulab.reported_hospital_evaluation.show"],
  },
  { path: "/reported-post-manage/talks/[id]", requiredPermissions: ["beaulab.reported_talk.show"] },
  { path: "/reported-post-manage/chats/[id]", requiredPermissions: ["beaulab.reported_chat_message.show"] },
  { path: "/notice-manage/notices/[id]", requiredPermissions: ["beaulab.notice.show"] },
  {
    path: "/notice-manage/notices/[id]/edit",
    requiredPermissions: ["beaulab.notice.update"],
    allPermissions: ["beaulab.notice.show"],
  },
  { path: "/notice-manage/notices/new", requiredPermissions: ["beaulab.notice.create"] },
  ...STATIC_ADMIN_ROUTE_PERMISSION_RULES,
];

function isDynamicSegment(segment: string) {
  return /^\[[^/]+\]$/.test(segment);
}

function matchRouteRule(pathname: string, rulePath: string) {
  if (rulePath === "/") {
    return pathname === "/";
  }

  const ruleSegments = rulePath.split("/").filter(Boolean);
  const pathSegments = pathname.split("/").filter(Boolean);
  const hasDynamicSegment = ruleSegments.some(isDynamicSegment);

  if (hasDynamicSegment) {
    if (ruleSegments.length !== pathSegments.length) {
      return false;
    }

    return ruleSegments.every((segment, index) => isDynamicSegment(segment) || segment === pathSegments[index]);
  }

  return pathname === rulePath || pathname.startsWith(`${rulePath}/`);
}

function getRuleScore(rulePath: string) {
  const segments = rulePath.split("/").filter(Boolean);

  return {
    staticSegmentCount: segments.filter((segment) => !isDynamicSegment(segment)).length,
    segmentCount: segments.length,
    pathLength: rulePath.length,
  };
}

export function resolveRoutePermissionRule(
  pathname: string | null,
  rules: RoutePermissionRule[],
): RoutePermissionRule | null {
  if (!pathname) return null;

  return (
    rules
      .filter((rule) => matchRouteRule(pathname, rule.path))
      .sort((a, b) => {
        const aScore = getRuleScore(a.path);
        const bScore = getRuleScore(b.path);

        if (aScore.staticSegmentCount !== bScore.staticSegmentCount) {
          return bScore.staticSegmentCount - aScore.staticSegmentCount;
        }

        if (aScore.segmentCount !== bScore.segmentCount) {
          return bScore.segmentCount - aScore.segmentCount;
        }

        return bScore.pathLength - aScore.pathLength;
      })[0] ?? null
  );
}

export function resolveRoutePermissions(pathname: string | null, rules: RoutePermissionRule[]): string[] {
  return resolveRoutePermissionRule(pathname, rules)?.requiredPermissions ?? [];
}
