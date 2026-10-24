import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { DEFAULT_POST_LOGIN_PATH } from "@/lib/auth/postLoginRedirect";

const PROTECTED_PREFIXES = ["/workouts", "/workout/", "/history", "/progress", "/profile", "/admin"];
// Browsing the preset template catalog needs no account - only *applying* one (a separate,
// already-auth-guarded API route) does. Carved out of "/workouts" so the home page can link
// guests straight into it, same as "/exercises" already works without sign-in.
const PUBLIC_EXCEPTIONS = ["/workouts/templates"];
// Sign-in/sign-up forms are pointless once signed in - send the user to their workouts instead.
const GUEST_ONLY_PATHS = ["/login", "/register"];

// React uses eval() in development only (to rebuild server-side call stacks); production never does,
// so the production policy stays strict.
const DEV_EVAL = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

function buildCsp(nonce: string) {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${DEV_EVAL}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ].join("; ");
}

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublicException = PUBLIC_EXCEPTIONS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
  const isProtected =
    !isPublicException &&
    PROTECTED_PREFIXES.some((prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix));

  const nonce = crypto.randomUUID().replace(/-/g, "");
  const csp = buildCsp(nonce);

  if (isProtected && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.headers.set("Content-Security-Policy", csp);
    return res;
  }

  if (req.auth && GUEST_ONLY_PATHS.includes(pathname)) {
    const res = NextResponse.redirect(new URL(DEFAULT_POST_LOGIN_PATH, req.nextUrl.origin));
    res.headers.set("Content-Security-Policy", csp);
    return res;
  }

  if (pathname.startsWith("/admin") && !req.auth?.user?.isAdmin) {
    const res = NextResponse.redirect(new URL("/", req.nextUrl.origin));
    res.headers.set("Content-Security-Policy", csp);
    return res;
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/).*)"],
};
