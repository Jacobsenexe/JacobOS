export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import {
  disconnectGoogle,
  getGoogleConfig,
  isAuthError,
  isGoogleConfigured,
  listCalendars,
} from "@/lib/google";

export async function GET() {
  const denied = await requireApiAuth();
  if (denied) return denied;
  const configured = isGoogleConfigured();
  const config = await getGoogleConfig();
  const connected = Boolean(configured && config?.refreshToken);

  if (!connected) {
    return NextResponse.json({ configured, connected: false, email: null, calendars: [], selected: [], defaultCalendarId: null });
  }

  try {
    const calendars = await listCalendars();
    let selected: string[] = JSON.parse(config!.selectedCalendarIds || "[]");
    const primary = calendars.find((c) => c.primary);
    if (selected.length === 0 && primary) selected = [primary.id];

    return NextResponse.json({
      configured,
      connected: true,
      email: config!.email,
      calendars,
      selected,
      defaultCalendarId: config!.defaultCalendarId || primary?.id || null,
    });
  } catch (err: any) {
    if (isAuthError(err)) {
      return NextResponse.json({
        configured,
        connected: false,
        expired: true,
        email: config!.email,
        calendars: [],
        selected: [],
        defaultCalendarId: null,
      });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { selected, defaultCalendarId } = await req.json();
    const data = {
      ...(Array.isArray(selected) ? { selectedCalendarIds: JSON.stringify(selected) } : {}),
      ...(defaultCalendarId !== undefined ? { defaultCalendarId } : {}),
    };
    await prisma.googleConfig.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    await disconnectGoogle();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
