export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import {
  CHALLENGE_COOKIE_NAME,
  CHALLENGE_MAX_AGE_SEC,
  SESSION_COOKIE_NAME,
  getAuthMode,
  isHttpsRequest,
  isSetupTokenConfigured,
  verifySessionToken,
  verifySetupToken,
} from "@/lib/auth";
import {
  RP_NAME,
  USER_DISPLAY_NAME,
  USER_ID_BYTES,
  USER_NAME,
  createStoredChallenge,
  parseTransports,
  resolveWebAuthnConfig,
} from "@/lib/webauthn";

export async function POST(req: NextRequest) {
  const mode = getAuthMode();
  if (mode === "misconfigured") {
    return NextResponse.json(
      { error: "AUTH_SECRET is not configured" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const setupToken = typeof body?.setupToken === "string" ? body.setupToken : "";

  const existing = await prisma.passkey.findMany({
    select: { id: true, transports: true },
  });

  if (existing.length === 0) {
    if (!isSetupTokenConfigured() || !(await verifySetupToken(setupToken))) {
      return NextResponse.json(
        { error: "Ungültiger oder fehlender Setup-Token" },
        { status: 403 }
      );
    }
  } else {
    const sessionToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authenticated = await verifySessionToken(sessionToken);
    if (!authenticated) {
      return NextResponse.json(
        { error: "Anmeldung erforderlich, um weitere Passkeys hinzuzufügen" },
        { status: 401 }
      );
    }
  }

  const { rpID } = resolveWebAuthnConfig(req);
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userID: USER_ID_BYTES,
    userName: USER_NAME,
    userDisplayName: USER_DISPLAY_NAME,
    attestationType: "none",
    excludeCredentials: existing.map((pk) => ({
      id: pk.id,
      transports: parseTransports(pk.transports),
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
    },
  });

  const challengeId = await createStoredChallenge(options.challenge, "registration");
  const res = NextResponse.json(options);
  res.cookies.set(CHALLENGE_COOKIE_NAME, challengeId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: CHALLENGE_MAX_AGE_SEC,
    secure: isHttpsRequest(req),
  });
  return res;
}
