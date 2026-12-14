import { betterAuth, APIError } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { passkey } from "@better-auth/passkey";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAuthMode,
  isSetupTokenConfigured,
  verifySetupToken,
} from "@/lib/auth-config";

function resolveBaseUrl(): string {
  if (process.env.BETTER_AUTH_URL) {
    return process.env.BETTER_AUTH_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

function buildTrustedOrigins(baseURL: string): string[] {
  const origins = new Set<string>([baseURL]);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.WEBAUTHN_ORIGIN) {
    for (const o of process.env.WEBAUTHN_ORIGIN.split(",")) {
      const trimmed = o.trim();
      if (trimmed) origins.add(trimmed);
    }
  }
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
  }
  return Array.from(origins);
}

const baseURL = resolveBaseUrl();

export const auth = betterAuth({
  secret:
    process.env.BETTER_AUTH_SECRET ||
    "local-dev-only-better-auth-secret-32chars",
  baseURL,
  trustedOrigins: buildTrustedOrigins(baseURL),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  session: {
    modelName: "AuthSession",
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
  },
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    passkey({
      rpName: "JacobOS",
      ...(process.env.WEBAUTHN_RP_ID
        ? { rpID: process.env.WEBAUTHN_RP_ID }
        : {}),
      ...(process.env.WEBAUTHN_ORIGIN
        ? { origin: process.env.WEBAUTHN_ORIGIN }
        : {}),
      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },
    }),
    nextCookies(),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const setupToken =
        ctx.headers?.get("x-setup-token") ??
        ctx.request?.headers?.get("x-setup-token") ??
        "";

      if (ctx.path.startsWith("/sign-up")) {
        const userCount = await prisma.user.count();
        if (userCount >= 1) {
          throw new APIError("FORBIDDEN", {
            message: "Registrierung ist geschlossen (Single-User-Modus).",
          });
        }
        if (!isSetupTokenConfigured() || !(await verifySetupToken(setupToken))) {
          throw new APIError("FORBIDDEN", {
            message: "Ungültiger oder fehlender Setup-Token.",
          });
        }
      }

      if (ctx.path === "/sign-in/email") {
        const passkeyCount = await prisma.passkey.count();
        if (passkeyCount > 0) {
          throw new APIError("FORBIDDEN", {
            message:
              "Passwort-Login ist deaktiviert. Bitte mit Passkey anmelden.",
          });
        }
        if (!isSetupTokenConfigured() || !(await verifySetupToken(setupToken))) {
          throw new APIError("FORBIDDEN", {
            message: "Ungültiger oder fehlender Setup-Token.",
          });
        }
      }

      if (ctx.path === "/passkey/delete-passkey") {
        const passkeyCount = await prisma.passkey.count();
        if (passkeyCount <= 1) {
          throw new APIError("BAD_REQUEST", {
            message:
              "Der letzte Passkey kann nicht gelöscht werden. Füge zuerst einen zweiten Passkey hinzu.",
          });
        }
      }
    }),
  },
});

export async function requireApiAuth(): Promise<NextResponse | null> {
  const mode = getAuthMode();
  if (mode === "disabled") {
    return null;
  }
  if (mode === "misconfigured") {
    return NextResponse.json(
      { error: "BETTER_AUTH_SECRET is not configured" },
      { status: 503 }
    );
  }

  const session = await auth.api.getSession({
    headers: headers(),
  });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
