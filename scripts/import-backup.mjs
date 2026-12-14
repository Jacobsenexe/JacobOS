import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const backupPath = path.resolve(process.argv[2] || "prisma/sqlite-backup.json");
  if (!fs.existsSync(backupPath)) {
    console.error(`Backup file not found: ${backupPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const themes = Array.isArray(raw.themes) ? raw.themes : [];
  const projects = Array.isArray(raw.projects) ? raw.projects : [];
  const sessions = Array.isArray(raw.sessions) ? raw.sessions : [];
  const calendarEvents = Array.isArray(raw.calendarEvents) ? raw.calendarEvents : [];
  const googleConfigs = Array.isArray(raw.googleConfigs) ? raw.googleConfigs : [];
  const userPreferences = Array.isArray(raw.userPreferences) ? raw.userPreferences : [];

  for (const t of themes) {
    await prisma.theme.upsert({
      where: { id: t.id },
      update: {
        name: t.name,
        description: t.description ?? null,
        color: t.color,
        icon: t.icon ?? null,
        createdAt: new Date(t.createdAt),
        updatedAt: new Date(t.updatedAt),
      },
      create: {
        id: t.id,
        name: t.name,
        description: t.description ?? null,
        color: t.color,
        icon: t.icon ?? null,
        createdAt: new Date(t.createdAt),
        updatedAt: new Date(t.updatedAt),
      },
    });
  }

  for (const pr of projects) {
    await prisma.project.upsert({
      where: { id: pr.id },
      update: {
        name: pr.name,
        description: pr.description ?? null,
        themeId: pr.themeId,
        createdAt: new Date(pr.createdAt),
        updatedAt: new Date(pr.updatedAt),
      },
      create: {
        id: pr.id,
        name: pr.name,
        description: pr.description ?? null,
        themeId: pr.themeId,
        createdAt: new Date(pr.createdAt),
        updatedAt: new Date(pr.updatedAt),
      },
    });
  }

  for (const s of sessions) {
    await prisma.session.upsert({
      where: { id: s.id },
      update: {
        themeId: s.themeId,
        projectId: s.projectId ?? null,
        startedAt: new Date(s.startedAt),
        endedAt: new Date(s.endedAt),
        durationSec: s.durationSec,
        notes: s.notes ?? null,
        createdAt: new Date(s.createdAt),
      },
      create: {
        id: s.id,
        themeId: s.themeId,
        projectId: s.projectId ?? null,
        startedAt: new Date(s.startedAt),
        endedAt: new Date(s.endedAt),
        durationSec: s.durationSec,
        notes: s.notes ?? null,
        createdAt: new Date(s.createdAt),
      },
    });
  }

  for (const ev of calendarEvents) {
    await prisma.calendarEvent.upsert({
      where: { id: ev.id },
      update: {
        title: ev.title,
        description: ev.description ?? null,
        startDate: new Date(ev.startDate),
        endDate: new Date(ev.endDate),
        allDay: Boolean(ev.allDay),
        color: ev.color ?? null,
        createdAt: new Date(ev.createdAt),
        updatedAt: new Date(ev.updatedAt),
      },
      create: {
        id: ev.id,
        title: ev.title,
        description: ev.description ?? null,
        startDate: new Date(ev.startDate),
        endDate: new Date(ev.endDate),
        allDay: Boolean(ev.allDay),
        color: ev.color ?? null,
        createdAt: new Date(ev.createdAt),
        updatedAt: new Date(ev.updatedAt),
      },
    });
  }

  for (const gc of googleConfigs) {
    await prisma.googleConfig.upsert({
      where: { id: gc.id },
      update: {
        refreshToken: gc.refreshToken ?? null,
        accessToken: gc.accessToken ?? null,
        tokenExpiry: gc.tokenExpiry ? new Date(gc.tokenExpiry) : null,
        email: gc.email ?? null,
        selectedCalendarIds: gc.selectedCalendarIds ?? "[]",
        defaultCalendarId: gc.defaultCalendarId ?? null,
        updatedAt: new Date(gc.updatedAt),
      },
      create: {
        id: gc.id,
        refreshToken: gc.refreshToken ?? null,
        accessToken: gc.accessToken ?? null,
        tokenExpiry: gc.tokenExpiry ? new Date(gc.tokenExpiry) : null,
        email: gc.email ?? null,
        selectedCalendarIds: gc.selectedCalendarIds ?? "[]",
        defaultCalendarId: gc.defaultCalendarId ?? null,
        updatedAt: new Date(gc.updatedAt),
      },
    });
  }

  for (const up of userPreferences) {
    await prisma.userPreference.upsert({
      where: { id: up.id },
      update: {
        activeThemeId: up.activeThemeId,
        breakIntervalMins: up.breakIntervalMins,
        notifications: Boolean(up.notifications),
      },
      create: {
        id: up.id,
        activeThemeId: up.activeThemeId,
        breakIntervalMins: up.breakIntervalMins,
        notifications: Boolean(up.notifications),
      },
    });
  }

  console.log("Backup imported successfully:", {
    themes: themes.length,
    projects: projects.length,
    sessions: sessions.length,
    calendarEvents: calendarEvents.length,
    googleConfigs: googleConfigs.length,
    userPreferences: userPreferences.length,
  });
}

main()
  .catch((err) => {
    console.error("Failed to import backup:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
