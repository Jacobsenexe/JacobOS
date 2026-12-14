export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const themes = await prisma.theme.findMany({
      include: {
        projects: {
          orderBy: { createdAt: "asc" },
        },
        sessions: {
          select: {
            durationSec: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const formatted = themes.map((theme) => {
      const totalDurationSec = theme.sessions.reduce((acc, s) => acc + s.durationSec, 0);
      return {
        id: theme.id,
        name: theme.name,
        description: theme.description,
        color: theme.color,
        icon: theme.icon,
        projects: theme.projects,
        totalDurationSec,
        sessionCount: theme.sessions.length,
        createdAt: theme.createdAt,
      };
    });

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { name, description, color, icon } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const theme = await prisma.theme.create({
      data: {
        name: name.trim(),
        description: description ? description.trim() : null,
        color: color || "#6366f1",
        icon: icon || "BookOpen",
      },
      include: {
        projects: true,
      },
    });

    return NextResponse.json(theme, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
