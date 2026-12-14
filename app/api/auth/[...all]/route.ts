export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { getAuthMode } from "@/lib/auth-config";

const handler = toNextJsHandler(auth);

function failClosedIfMisconfigured() {
  if (getAuthMode() === "misconfigured") {
    return NextResponse.json(
      { error: "BETTER_AUTH_SECRET is not configured" },
      { status: 503 }
    );
  }
  return null;
}

export async function GET(req: Request) {
  const denied = failClosedIfMisconfigured();
  if (denied) return denied;
  return handler.GET(req);
}

export async function POST(req: Request) {
  const denied = failClosedIfMisconfigured();
  if (denied) return denied;
  return handler.POST(req);
}
