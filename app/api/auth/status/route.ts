export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  getAuthMode,
  isSetupTokenConfigured,
  verifySessionToken,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const mode = getAuthMode();
  const setupConfigured = isSetupTokenConfigured();

  if (mode === "disabled") {
    return NextResponse.json({
      mode,
      authenticated: true,
      hasPasskeys: false,
      setupConfigured,
    });
  }

  if (mode === "misconfigured") {
    return NextResponse.json({
      mode,
      authenticated: false,
      hasPasskeys: false,
      setupConfigured,
    });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token);

  try {
    const count = await prisma.passkey.count();
    return NextResponse.json({
      mode,
      authenticated,
      hasPasskeys: count > 0,
      setupConfigured,
    });
  } catch (err) {
    console.error("Failed to query passkey count:", err);
    return NextResponse.json({
      mode,
      authenticated,
      hasPasskeys: null,
      dbError: true,
      setupConfigured,
    });
  }
}
