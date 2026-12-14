export const SESSION_COOKIE_NAME = "jacobos_session";
export const CHALLENGE_COOKIE_NAME = "jacobos_challenge_id";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 days
export const CHALLENGE_MAX_AGE_SEC = 300; // 5 minutes

export type AuthMode = "enabled" | "disabled" | "misconfigured";

const encoder = new TextEncoder();

export function getAuthMode(): AuthMode {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length > 0) {
    return "enabled";
  }
  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    return "misconfigured";
  }
  return "disabled";
}

export function isSetupTokenConfigured(): boolean {
  return Boolean(process.env.AUTH_SETUP_TOKEN && process.env.AUTH_SETUP_TOKEN.length > 0);
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function verifySetupToken(input: string): Promise<boolean> {
  const expected = process.env.AUTH_SETUP_TOKEN;
  if (!expected || !input) return false;

  const [inputHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);

  return timingSafeEqual(new Uint8Array(inputHash), new Uint8Array(expectedHash));
}

async function getSigningKey(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length === 0) {
    throw new Error("AUTH_SECRET is not configured");
  }

  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

export async function createSessionToken(): Promise<string> {
  const exp = Date.now() + SESSION_MAX_AGE_SEC * 1000;
  const payload = String(exp);
  const key = await getSigningKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token || getAuthMode() !== "enabled") {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }

  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp <= Date.now()) {
    return false;
  }

  try {
    const key = await getSigningKey();
    const expectedSig = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, encoder.encode(parts[0]))
    );
    const actualSig = base64UrlToBytes(parts[1]);
    return timingSafeEqual(actualSig, expectedSig);
  } catch {
    return false;
  }
}

export function sanitizeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) {
    return "/";
  }
  return raw;
}

export function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return forwardedProto === "https" || req.url.startsWith("https://");
}
