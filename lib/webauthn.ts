import { prisma } from "@/lib/prisma";

export const RP_NAME = "JacobOS";
export const USER_ID_BYTES = new TextEncoder().encode("jacobos-owner");
export const USER_NAME = "jacob@jacobos.local";
export const USER_DISPLAY_NAME = "Jacob";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export function resolveWebAuthnConfig(req: Request): {
  rpID: string;
  expectedOrigins: string[];
} {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim() || new URL(req.url).host;

  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwardedProto ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  const rpID = process.env.WEBAUTHN_RP_ID?.trim() || host.split(":")[0];

  const envOrigins = process.env.WEBAUTHN_ORIGIN?.trim();
  const expectedOrigins = envOrigins
    ? envOrigins
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean)
    : [`${proto}://${host}`];

  return { rpID, expectedOrigins };
}

export async function createStoredChallenge(
  challenge: string,
  type: "registration" | "authentication"
): Promise<string> {
  const now = new Date();
  await prisma.authChallenge
    .deleteMany({ where: { expiresAt: { lt: now } } })
    .catch(() => {});

  const record = await prisma.authChallenge.create({
    data: {
      challenge,
      type,
      expiresAt: new Date(now.getTime() + CHALLENGE_TTL_MS),
    },
  });

  return record.id;
}

export async function consumeStoredChallenge(
  challengeId: string | undefined,
  expectedType: "registration" | "authentication"
): Promise<string | null> {
  if (!challengeId) return null;

  const record = await prisma.authChallenge.findUnique({
    where: { id: challengeId },
  });

  // Single-use: always delete immediately even if expired or type-mismatched
  await prisma.authChallenge
    .delete({ where: { id: challengeId } })
    .catch(() => {});

  if (!record || record.type !== expectedType || record.expiresAt <= new Date()) {
    return null;
  }

  return record.challenge;
}

export function parseTransports(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t) => typeof t === "string") : [];
  } catch {
    return [];
  }
}
