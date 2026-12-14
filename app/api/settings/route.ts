export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoogleConfig, isGoogleConfigured } from "@/lib/google";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    let preference = await prisma.userPreference.findUnique({ where: { id: "default" } });
    if (!preference) {
      preference = await prisma.userPreference.create({ data: { id: "default" } });
    }

    const googleConfig = await getGoogleConfig();

    return NextResponse.json({
      preference,
      google: {
        configured: isGoogleConfigured(),
        connected: Boolean(isGoogleConfigured() && googleConfig?.refreshToken),
        email: googleConfig?.email || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { action, activeThemeId, breakIntervalMins, notifications } = body;

    if (action === "save-preferences") {
      const updated = await prisma.userPreference.upsert({
        where: { id: "default" },
        update: {
          ...(activeThemeId ? { activeThemeId } : {}),
          ...(breakIntervalMins !== undefined ? { breakIntervalMins: Number(breakIntervalMins) } : {}),
          ...(notifications !== undefined ? { notifications: Boolean(notifications) } : {}),
        },
        create: {
          id: "default",
          activeThemeId: activeThemeId || "linear-dark",
          breakIntervalMins: breakIntervalMins ? Number(breakIntervalMins) : 45,
          notifications: notifications !== undefined ? Boolean(notifications) : true,
        },
      });
      return NextResponse.json({ success: true, preference: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
