export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import {
  CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  createSessionToken,
  getAuthMode,
  isHttpsRequest,
} from "@/lib/auth";
import {
  consumeStoredChallenge,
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

  const body = await req.json().catch(() => null);
  const response = body?.response ?? body;
  if (!response?.id) {
    return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }

  const challengeId = req.cookies.get(CHALLENGE_COOKIE_NAME)?.value;
  const expectedChallenge = await consumeStoredChallenge(challengeId, "authentication");
  if (!expectedChallenge) {
    return NextResponse.json(
      { error: "Anmelde-Challenge abgelaufen. Bitte erneut versuchen." },
      { status: 400 }
    );
  }

  const passkey = await prisma.passkey.findUnique({
    where: { id: String(response.id) },
  });

  if (!passkey) {
    return NextResponse.json({ error: "Unbekannter Passkey" }, { status: 401 });
  }

  const { rpID, expectedOrigins } = resolveWebAuthnConfig(req);
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: expectedOrigins,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.id,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: parseTransports(passkey.transports),
      },
    });
  } catch (err) {
    console.error("Passkey authentication verification error:", err);
    return NextResponse.json(
      { error: "Passkey-Anmeldung fehlgeschlagen" },
      { status: 401 }
    );
  }

  if (!verification.verified) {
    return NextResponse.json(
      { error: "Passkey-Anmeldung fehlgeschlagen" },
      { status: 401 }
    );
  }

  await prisma.passkey.update({
    where: { id: passkey.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    },
  });

  const sessionToken = await createSessionToken();
  const isHttps = isHttpsRequest(req);

  const res = NextResponse.json({ success: true });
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
