/**
 * Where a user lands after signing in or registering. The marketing page at "/" is for visitors;
 * a signed-in user came to train, so the default is their workouts hub (start a session, pick a
 * workout). A `callbackUrl` - set by the proxy when a guest hits a protected page - wins, but only
 * if it's a same-origin path: an absolute or protocol-relative URL ("//evil.com") would make the
 * login form an open redirect.
 */
export const DEFAULT_POST_LOGIN_PATH = "/workouts";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

export function postLoginRedirect(callbackUrl: string | null | undefined): string {
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//") || callbackUrl.startsWith("/\\")) {
    return DEFAULT_POST_LOGIN_PATH;
  }
  const path = callbackUrl.split(/[?#]/)[0];
  // Sending someone back to "/" or to the login page itself would undo the point of this helper.
  if (path === "/" || AUTH_PAGES.some((page) => path === page || path.startsWith(`${page}/`))) {
    return DEFAULT_POST_LOGIN_PATH;
  }
  return callbackUrl;
}
