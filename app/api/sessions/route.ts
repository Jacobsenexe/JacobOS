export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { searchParams } = new URL(req.url);
    const themeId = searchParams.get("themeId");
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 50;

    const sessions = await prisma.session.findMany({
      where: themeId ? { themeId } : undefined,
      include: {
        theme: {
          select: { id: true, name: true, color: true, icon: true },
        },
        project: {
          select: { id: true, name: true },
        },
      },
      orderBy: { startedAt: "desc" },
      take: limit,
    });

    return NextResponse.json(sessions);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { themeId, projectId, startedAt, endedAt, durationSec, notes } = body;

    if (!themeId || !startedAt || !endedAt || durationSec === undefined) {
      return NextResponse.json(
        { error: "themeId, startedAt, endedAt, and durationSec are required" },
        { status: 400 }
      );
    }

    const session = await prisma.session.create({
      data: {
        themeId,
        projectId: projectId || null,
        startedAt: new Date(startedAt),
        endedAt: new Date(endedAt),
        durationSec: Math.max(1, Math.round(durationSec)),
        notes: notes ? notes.trim() : null,
      },
      include: {
        theme: true,
        project: true,
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
