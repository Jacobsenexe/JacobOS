export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { google } from "googleapis";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { createOAuthClient, resolveRedirectUri } from "@/lib/google";

export async function GET(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(new URL(`/settings?google=error&reason=${error || "no-code"}`, req.url));
  }

  try {
    const redirectUri = resolveRedirectUri(req);
    const client = createOAuthClient(redirectUri);
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    let email: string | null = null;
    try {
      const info = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
      email = info.data.email || null;
    } catch {
      // email is only cosmetic
    }

    const existing = await prisma.googleConfig.findUnique({ where: { id: "default" } });
    const data = {
      accessToken: tokens.access_token ?? null,
      tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      email,
      // keep the old refresh token if Google didn't send a new one
      refreshToken: tokens.refresh_token ?? existing?.refreshToken ?? null,
    };

    await prisma.googleConfig.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });

    return NextResponse.redirect(new URL("/settings?google=connected", req.url));
  } catch (err: any) {
    console.error("Google OAuth callback failed:", err?.message);
    return NextResponse.redirect(new URL("/settings?google=error&reason=token-exchange", req.url));
  }
}
