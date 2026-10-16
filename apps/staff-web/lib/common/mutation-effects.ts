type MutationEffects = { scopes?: readonly string[]; navigationBadges: boolean };

const contentScopes = [
  "talks",
  "talk-comments",
  "hospital-reviews",
  "hospital-review-comments",
  "hospital-evaluations",
  "videos",
];
const walletScopes = ["hospital-wallets", "hospital-wallet-operations", "hospitals"];

const scopesByResource: Record<string, readonly string[]> = {
  "harmful-words": ["harmful-words", "nickname-words", "operation-histories"],
  "nickname-words": ["nickname-words", "operation-histories"],
  "consultation-pricing": ["hospital-events", "remote-consultations"],
  "ad-pricing": ["ad-pricing", "hospital-event-ads"],
  staffs: ["staffs", "operation-histories"],
  "banner-exposures": ["banner-exposures", "operation-histories"],
  "event-exposures": ["event-exposures", "operation-histories"],
  "review-exposures": ["review-exposures", "operation-histories"],
  "video-exposures": ["video-exposures", "operation-histories"],
  "remote-consultations": ["remote-consultations"],
  hospitals: [
    "hospitals",
    "hospital-wallets",
    "doctors",
    "hospital-events",
    "hospital-event-ads",
    "hospital-evaluations",
    "hospital-reviews",
    "videos",
  ],
  doctors: ["doctors", "hospital-events", "videos"],
  "hospital-entries": ["hospital-entries"],
  "hospital-events": [
    "hospital-events",
    "hospital-event-ads",
    "hospital-event-dbs",
    "hospital-event-real-model-dbs",
    "hospital-wallets",
    "hospital-wallet-operations",
  ],
  "hospital-event-ads": ["hospital-event-ads", "hospital-events", ...walletScopes],
  "hospital-event-dbs": ["hospital-event-dbs", ...walletScopes],
  "hospital-event-real-model-dbs": ["hospital-event-real-model-dbs", ...walletScopes],
  "hospital-wallets": walletScopes,
  "hospital-wallet-operations": walletScopes,
  users: ["account-users", "reported-content", ...contentScopes],
  "reported-contents": ["reported-content", "account-users", ...contentScopes],
  talks: ["talks", "talk-comments", "reported-content"],
  "talk-comments": ["talks", "talk-comments", "reported-content"],
  "hospital-reviews": ["hospital-reviews", "hospital-review-comments", "reported-content"],
  "hospital-review-comments": ["hospital-reviews", "hospital-review-comments", "reported-content"],
  "hospital-evaluations": ["hospital-evaluations", "reported-content", "hospitals"],
  videos: ["videos", "hashtags", "reported-content"],
  hashtags: ["hashtags", "videos"],
  categories: [
    "talks",
    "hospital-evaluations",
    "remote-consultations",
    "beauties",
    "beauty-experts",
    "consultation-pricing",
    "category-topics",
    "categories",
    "hospital-events",
    "hospital-event-ads",
    "hospitals",
    "doctors",
    "hospital-reviews",
    "videos",
    "banner-exposures",
    "event-exposures",
    "review-exposures",
    "video-exposures",
    "operation-histories",
  ],
  "category-topics": ["category-topics", "categories", "hospital-events", "operation-histories"],
  notices: ["notices"],
  "hospital-promotions": ["hospital-promotions"],
  "hospital-chatbot": ["hospital-chatbot", "dashboard", "notifications"],
};

export function getMutationEffects(path: string): MutationEffects {
  const pathname = path.split("?")[0].replace(/\/$/, "");
  const resource = pathname.split("/").filter(Boolean)[0];
  if (resource === "profile") return { scopes: ["staffs"], navigationBadges: false };
  if (resource === "password") return { scopes: [], navigationBadges: false };
  if (resource === "security") return { scopes: ["staffs"], navigationBadges: false };
  if (resource === "developer-tools") return { scopes: [], navigationBadges: false };
  if (resource === "app-versions") return { scopes: ["app-versions"], navigationBadges: false };
  if (resource === "notifications") return { scopes: ["notifications"], navigationBadges: false };
  if (/^\/hospital-chatbot\/consultations\/[^/]+\/read$/.test(pathname))
    return { scopes: ["notifications"], navigationBadges: false };
  if (/^\/hospital-chatbot\/consultations\/[^/]+\/messages$/.test(pathname))
    return { scopes: ["hospital-chatbot", "notifications"], navigationBadges: false };
  if (
    ["auth", "notes", "hospital-account-invitations"].includes(resource) ||
    /^\/hospitals\/(?:check-name|check-business-number)$/.test(pathname) ||
    /^\/hospitals\/[^/]+\/password-reset-link$/.test(pathname) ||
    pathname === "/hospital-wallets/balance-notices" ||
    pathname === "/nickname-words/validate" ||
    /^\/harmful-words\/(?:validate|check)$/.test(pathname) ||
    /^\/(?:notices|hospital-promotions)\/editor-images(?:\/|$)/.test(pathname)
  )
    return { scopes: [], navigationBadges: false };

  // Keep unknown endpoints conservative until their cross-domain effects are classified.
  return { scopes: scopesByResource[resource], navigationBadges: true };
}
