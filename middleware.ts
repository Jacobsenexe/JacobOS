import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getAuthMode,
  verifySessionToken,
} from "@/lib/auth";

const PUBLIC_PATHS = new Set([
  "/api/auth/status",
  "/api/auth/logout",
  "/api/auth/passkey/login/options",
  "/api/auth/passkey/login/verify",
  "/api/auth/passkey/register/options",
  "/api/auth/passkey/register/verify",
  "/manifest.webmanifest",
  "/icon.svg",
  "/favicon.ico",
]);

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|manifest.webmanifest).*)",
  ],
};

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const mode = getAuthMode();

  if (mode === "disabled") {
    if (pathname === "/login") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  if (mode === "misconfigured") {
    if (pathname === "/login") {
      return NextResponse.next();
    }
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "AUTH_SECRET is not configured" },
        { status: 503 }
      );
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token);

  if (pathname === "/login") {
    if (authenticated) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  if (!authenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("from", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}
