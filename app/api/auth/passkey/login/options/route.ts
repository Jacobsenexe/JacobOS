export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import {
  CHALLENGE_COOKIE_NAME,
  CHALLENGE_MAX_AGE_SEC,
  getAuthMode,
  isHttpsRequest,
} from "@/lib/auth";
import {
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

  const passkeys = await prisma.passkey.findMany({
    select: { id: true, transports: true },
  });

  if (passkeys.length === 0) {
    return NextResponse.json(
      { error: "Noch kein Passkey eingerichtet" },
      { status: 400 }
    );
  }

  const { rpID } = resolveWebAuthnConfig(req);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
    allowCredentials: passkeys.map((pk) => ({
      id: pk.id,
      transports: parseTransports(pk.transports),
    })),
  });

  const challengeId = await createStoredChallenge(options.challenge, "authentication");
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
