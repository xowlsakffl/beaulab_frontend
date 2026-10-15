const DEFAULT_LOGIN_PATH = "/hospital-dashboard/dashboard";

export function buildLoginRedirectPath(path: string): string {
  return `/login?next=${encodeURIComponent(safeLoginPath(path))}`;
}

export function safeLoginPath(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  ) {
    return DEFAULT_LOGIN_PATH;
  }
  try {
    const base = "https://staff.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//") || url.pathname === "/login") return DEFAULT_LOGIN_PATH;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_LOGIN_PATH;
  }
}
