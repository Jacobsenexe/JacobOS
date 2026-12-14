export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAuthMode, isSetupTokenConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const mode = getAuthMode();
  const setupConfigured = isSetupTokenConfigured();

  if (mode === "disabled") {
    return NextResponse.json({
      mode,
      authenticated: true,
      hasUsers: false,
      hasPasskeys: false,
      setupConfigured,
      user: null,
    });
  }

  if (mode === "misconfigured") {
    return NextResponse.json({
      mode,
      authenticated: false,
      hasUsers: false,
      hasPasskeys: false,
      setupConfigured,
      user: null,
    });
  }

  try {
    const [session, userCount, passkeyCount] = await Promise.all([
      auth.api.getSession({ headers: headers() }),
      prisma.user.count(),
      prisma.passkey.count(),
    ]);

    return NextResponse.json({
      mode,
      authenticated: Boolean(session),
      hasUsers: userCount > 0,
      hasPasskeys: passkeyCount > 0,
      setupConfigured,
      user: session?.user
        ? { name: session.user.name, email: session.user.email }
        : null,
    });
  } catch (err) {
    console.error("Failed to fetch setup status:", err);
    return NextResponse.json({
      mode,
      authenticated: false,
      hasUsers: null,
      hasPasskeys: null,
      dbError: true,
      setupConfigured,
      user: null,
    });
  }
}
