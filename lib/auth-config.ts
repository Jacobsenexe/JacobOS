export type AuthMode = "enabled" | "disabled" | "misconfigured";

const encoder = new TextEncoder();

export function getAuthMode(): AuthMode {
  const secret = process.env.BETTER_AUTH_SECRET;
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

export async function verifySetupToken(input: string): Promise<boolean> {
  const expected = process.env.AUTH_SETUP_TOKEN;
  if (!expected || !input) return false;

  const [inputHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);

  return timingSafeEqual(new Uint8Array(inputHash), new Uint8Array(expectedHash));
}

export function sanitizeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) {
    return "/";
  }
  return raw;
}
