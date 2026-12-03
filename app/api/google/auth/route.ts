export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getAuthUrl, isGoogleConfigured } from "@/lib/google";

export async function GET(req: Request) {
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/settings?google=missing-env", req.url));
  }
  return NextResponse.redirect(getAuthUrl());
}
