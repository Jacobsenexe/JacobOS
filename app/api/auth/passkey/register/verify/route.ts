export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import {
  CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  createSessionToken,
  getAuthMode,
  isHttpsRequest,
  isSetupTokenConfigured,
  verifySessionToken,
  verifySetupToken,
} from "@/lib/auth";
import { consumeStoredChallenge, resolveWebAuthnConfig } from "@/lib/webauthn";

export async function POST(req: NextRequest) {
  const mode = getAuthMode();
  if (mode === "misconfigured") {
    return NextResponse.json(
      { error: "AUTH_SECRET is not configured" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body?.response) {
    return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }

  const setupToken = typeof body?.setupToken === "string" ? body.setupToken : "";
  const existingCount = await prisma.passkey.count();

  if (existingCount === 0) {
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

  const challengeId = req.cookies.get(CHALLENGE_COOKIE_NAME)?.value;
  const expectedChallenge = await consumeStoredChallenge(challengeId, "registration");
  if (!expectedChallenge) {
    return NextResponse.json(
      { error: "Challenge abgelaufen oder ungültig. Bitte erneut versuchen." },
      { status: 400 }
    );
  }

  const { rpID, expectedOrigins } = resolveWebAuthnConfig(req);
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge,
      expectedOrigin: expectedOrigins,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
  } catch (err: any) {
    console.error("Passkey registration verification error:", err);
    return NextResponse.json(
      { error: "Passkey-Verifizierung fehlgeschlagen" },
      { status: 400 }
    );
  }

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json(
      { error: "Passkey-Verifizierung fehlgeschlagen" },
      { status: 400 }
    );
  }

  const {
    credential,
    credentialDeviceType,
    credentialBackedUp,
  } = verification.registrationInfo;

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  const deviceName = (rawName || "Mein Gerät").slice(0, 60);
  const transports = Array.isArray(body.response?.response?.transports)
    ? body.response.response.transports.filter((t: unknown) => typeof t === "string")
    : credential.transports || [];

  const created = await prisma.passkey.create({
    data: {
      id: credential.id,
      name: deviceName,
      publicKey: Buffer.from(credential.publicKey),
      counter: BigInt(credential.counter),
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: JSON.stringify(transports),
    },
    select: {
      id: true,
      name: true,
      deviceType: true,
      backedUp: true,
      createdAt: true,
    },
  });

  const sessionToken = await createSessionToken();
  const isHttps = isHttpsRequest(req);

  const res = NextResponse.json({ success: true, passkey: created });
  res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
    secure: isHttps,
  });
  res.cookies.set(CHALLENGE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isHttps,
  });
  return res;
}
