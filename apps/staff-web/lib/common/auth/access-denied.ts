export const STAFF_ACCESS_DENIED_EVENT = "staff:access-denied";
export const ACCESS_DENIED_PATH = "/access-denied";

export type StaffAccessDenied = {
  pagePath: string;
  apiPath: string;
  method: string;
};

// 페이지 본문 조회만 이동 대상으로 삼는다. 검색 모달·메모·이력·저장 실패는 해당 영역에 남긴다.
const PAGE_RESOURCES: Record<string, string[]> = {
  "/hospital-dashboard/dashboard": ["/dashboard"],
  "/hospital-manage/hospitals": ["/hospitals"],
  "/hospital-manage/doctors": ["/doctors"],
  "/hospital-manage/hospital-entries": ["/hospital-entries"],
  "/wallet-manage/deposits": ["/hospital-wallets/dashboard", "/hospital-wallets/dashboard/top-hospitals"],
  "/wallet-manage/history": ["/hospital-wallet-operations"],
  "/wallet-manage/hospitals": ["/hospital-wallets"],
  "/customer-db-manage/events": ["/hospital-event-dbs"],
  "/customer-db-manage/consultations": ["/remote-consultations"],
  "/customer-db-manage/real-models": ["/hospital-event-real-model-dbs"],
  "/ads-manage/events": ["/hospital-events"],
  "/ads-manage/event-ads": ["/hospital-event-ads"],
  "/ads-manage/calendar": ["/hospital-event-ads/calendar"],
  "/video-manage/videos": ["/videos"],
  "/video-manage/consents": ["/videos/consents"],
  "/post-manage/surgery-reviews": ["/hospital-reviews", "/hospital-review-comments"],
  "/post-manage/treatment-reviews": ["/hospital-reviews", "/hospital-review-comments"],
  "/post-manage/talks": ["/talks", "/talk-comments"],
  "/post-manage/hospital-evaluations": ["/hospital-evaluations"],
  "/reported-post-manage/surgery-reviews": [
    "/reported-contents/hospital-reviews/surgery",
    "/reported-contents/hospital-review-comments/surgery",
  ],
  "/reported-post-manage/treatment-reviews": [
    "/reported-contents/hospital-reviews/treatment",
    "/reported-contents/hospital-review-comments/treatment",
  ],
  "/reported-post-manage/talks": ["/reported-contents/talks", "/reported-contents/talk-comments"],
  "/reported-post-manage/hospital-evaluations": ["/reported-contents/hospital-evaluations"],
  "/reported-post-manage/chats": ["/reported-contents/chats"],
  "/user-manage/users": ["/users"],
  "/user-manage/statistics": ["/users/statistics/summary", "/users/statistics/channels", "/users/statistics/visits"],
  "/notice-manage/notices": ["/notices"],
  "/promotion-manage/hospitals": ["/hospital-promotions", "/hospital-promotions/board"],
  "/content-manage/banners": ["/banner-exposures", "/banner-exposures/board"],
  "/content-manage/other-exposures": ["/banner-exposures", "/banner-exposures/board"],
  "/admin-settings/event-display-positions": ["/event-exposures/board"],
  "/content-manage/reviews": ["/review-exposures/board"],
  "/content-manage/videos": ["/video-exposures/board"],
  "/hospital-chatbot/statistics": ["/hospital-chatbot/statistics", "/hospital-chatbot/statistics/live"],
  "/hospital-chatbot/consultations": ["/hospital-chatbot/consultations"],
  "/hospital-chatbot/qnas": ["/hospital-chatbot/qnas", "/hospital-chatbot/qnas/tree"],
  "/hospital-chatbot/operating-hours": ["/hospital-chatbot/operating-hours", "/hospital-chatbot/message-settings"],
  "/admin-settings/staff": ["/staffs"],
  "/admin-settings/security": ["/security"],
  "/admin-settings/db-pricing": ["/consultation-pricing"],
  "/admin-settings/ad-pricing": ["/ad-pricing"],
  "/category-hashtag-manage/categories": ["/categories/management", "/category-topics"],
  "/admin-settings/harmful-words": ["/harmful-words"],
  "/admin-settings/nicknames": ["/nickname-words"],
  "/notifications": ["/notifications"],
};

export function isPageAccessDenied({ pagePath, apiPath, method }: StaffAccessDenied): boolean {
  if (method !== "GET") return false;
  const endpoint = apiPath.split("?")[0];
  return Object.entries(PAGE_RESOURCES).some(([page, resources]) => {
    if (pagePath === page) return resources.includes(endpoint);
    if (!pagePath.startsWith(`${page}/`)) return false;
    const suffix = pagePath.slice(page.length).replace(/\/edit$/, "");
    if (!/^\/\d+(?:\/quotes(?:\/\d+)?)?$/.test(suffix)) return false;
    if (page.startsWith("/reported-post-manage/")) {
      return /^\/reported-contents\/detail\/[^/]+\/\d+$/.test(endpoint) && endpoint.endsWith(suffix);
    }
    return endpoint === `${resources[0]}${suffix}`;
  });
}
