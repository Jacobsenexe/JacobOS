export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getAuthMode,
  verifySessionToken,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const mode = getAuthMode();
  if (mode === "disabled") {
    return NextResponse.json({ mode, authenticated: true });
  }
  if (mode === "misconfigured") {
    return NextResponse.json({ mode, authenticated: false });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token);
  return NextResponse.json({ mode, authenticated });
}
