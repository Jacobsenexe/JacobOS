export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import type { ActiveTimer } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function computeElapsedSeconds(row: ActiveTimer): number {
  if (row.isRunning && !row.isPaused && row.resumedAt) {
    return (
      row.baseElapsedSec +
      Math.max(0, Math.floor((Date.now() - row.resumedAt.getTime()) / 1000))
    );
  }
  return row.baseElapsedSec;
}

function formatTimerRow(row: ActiveTimer) {
  return {
    isRunning: row.isRunning,
    isPaused: row.isPaused,
    elapsedSeconds: computeElapsedSeconds(row),
    baseElapsedSec: row.baseElapsedSec,
    resumedAt: row.resumedAt ? row.resumedAt.getTime() : null,
    sessionStartAt: row.sessionStartAt ? row.sessionStartAt.toISOString() : null,
    theme:
      row.themeId && row.themeName
        ? {
            id: row.themeId,
            name: row.themeName,
            color: row.themeColor || "#6366f1",
          }
        : null,
    project:
      row.projectId && row.projectName
        ? {
            id: row.projectId,
            name: row.projectName,
          }
        : null,
    updatedAt: row.updatedAt.getTime(),
  };
}

async function getOrCreateDefaultTimer(): Promise<ActiveTimer> {
  const existing = await prisma.activeTimer.findUnique({
    where: { id: "default" },
  });
  if (existing) return existing;
  return prisma.activeTimer.create({
    data: { id: "default" },
  });
}

export async function GET() {
  try {
    const row = await getOrCreateDefaultTimer();
    return NextResponse.json(formatTimerRow(row));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load timer status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, theme, project, sessionStartAt, elapsedSeconds, isPaused } = body;

    if (action === "start") {
      const paused = Boolean(isPaused);
      const base = Math.max(0, Math.floor(typeof elapsedSeconds === "number" ? elapsedSeconds : 0));
      const now = new Date();
      const startDate = sessionStartAt ? new Date(sessionStartAt) : now;

      const updated = await prisma.activeTimer.upsert({
        where: { id: "default" },
        update: {
          isRunning: true,
          isPaused: paused,
          baseElapsedSec: base,
          resumedAt: paused ? null : now,
          sessionStartAt: startDate,
          themeId: theme?.id ?? null,
          themeName: theme?.name ?? null,
          themeColor: theme?.color ?? "#6366f1",
          projectId: project?.id ?? null,
          projectName: project?.name ?? null,
        },
        create: {
          id: "default",
          isRunning: true,
          isPaused: paused,
          baseElapsedSec: base,
          resumedAt: paused ? null : now,
          sessionStartAt: startDate,
          themeId: theme?.id ?? null,
          themeName: theme?.name ?? null,
          themeColor: theme?.color ?? "#6366f1",
          projectId: project?.id ?? null,
          projectName: project?.name ?? null,
        },
      });

      return NextResponse.json(formatTimerRow(updated));
    }

    if (action === "pause") {
      const row = await getOrCreateDefaultTimer();
      const frozen =
        typeof elapsedSeconds === "number"
          ? Math.max(0, Math.floor(elapsedSeconds))
          : computeElapsedSeconds(row);

      const updated = await prisma.activeTimer.update({
        where: { id: "default" },
        data: {
          isPaused: true,
          baseElapsedSec: frozen,
          resumedAt: null,
        },
      });

      return NextResponse.json(formatTimerRow(updated));
    }

    if (action === "resume") {
      const row = await getOrCreateDefaultTimer();
      const base =
        typeof elapsedSeconds === "number"
          ? Math.max(0, Math.floor(elapsedSeconds))
          : row.baseElapsedSec;

      const updated = await prisma.activeTimer.update({
        where: { id: "default" },
        data: {
          isPaused: false,
          resumedAt: new Date(),
          baseElapsedSec: base,
        },
      });

      return NextResponse.json(formatTimerRow(updated));
    }

    if (action === "toggle-pause") {
      const row = await getOrCreateDefaultTimer();
      if (!row.isRunning) {
        return NextResponse.json(formatTimerRow(row));
      }

      if (row.isPaused) {
        const updated = await prisma.activeTimer.update({
          where: { id: "default" },
          data: {
            isPaused: false,
            resumedAt: new Date(),
          },
        });
        return NextResponse.json(formatTimerRow(updated));
      }

      const frozen = computeElapsedSeconds(row);
      const updated = await prisma.activeTimer.update({
        where: { id: "default" },
        data: {
          isPaused: true,
          baseElapsedSec: frozen,
          resumedAt: null,
        },
      });
      return NextResponse.json(formatTimerRow(updated));
    }

    if (action === "stop") {
      const updated = await prisma.activeTimer.upsert({
        where: { id: "default" },
        update: {
          isRunning: false,
          isPaused: false,
          baseElapsedSec: 0,
          resumedAt: null,
          sessionStartAt: null,
          themeId: null,
          themeName: null,
          themeColor: null,
          projectId: null,
          projectName: null,
        },
        create: {
          id: "default",
          isRunning: false,
          isPaused: false,
          baseElapsedSec: 0,
          resumedAt: null,
          sessionStartAt: null,
          themeId: null,
          themeName: null,
          themeColor: null,
          projectId: null,
          projectName: null,
        },
      });

      return NextResponse.json(formatTimerRow(updated));
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update timer status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
