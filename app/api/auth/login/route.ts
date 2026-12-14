export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  createSessionToken,
  getAuthMode,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  const mode = getAuthMode();
  if (mode === "misconfigured") {
    return NextResponse.json(
      { error: "AUTH_PASSWORD is not configured" },
      { status: 503 }
    );
  }

  if (mode === "disabled") {
    return NextResponse.json({ success: true });
  }

  let body: { password?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }

  const ok = await verifyPassword(String(body.password ?? ""));
  if (!ok) {
    return NextResponse.json({ error: "Ungültiges Passwort" }, { status: 401 });
  }

  const token = await createSessionToken();
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.url.startsWith("https://");

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
    secure: isHttps,
  });
  return res;
}
