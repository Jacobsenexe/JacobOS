export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { startOfWeek, startOfDay, subDays, format, differenceInDays } from "date-fns";

export async function GET() {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const oneYearAgo = subDays(now, 365);

    // Fetch all sessions in the last year
    const sessions = await prisma.session.findMany({
      where: {
        startedAt: {
          gte: oneYearAgo,
        },
      },
      include: {
        theme: { select: { id: true, name: true, color: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { startedAt: "asc" },
    });

    let totalSecondsAllTime = 0;
    let totalSecondsThisWeek = 0;
    let totalSecondsToday = 0;

    const themeMap: Record<string, { id: string; name: string; color: string; seconds: number; sessionCount: number }> = {};
    const projectMap: Record<string, { name: string; themeName: string; seconds: number }> = {};
    const dailyMap: Record<string, number> = {}; // YYYY-MM-DD -> seconds

    for (const session of sessions) {
      const dur = session.durationSec;
      totalSecondsAllTime += dur;

      const sessionDate = new Date(session.startedAt);
      if (sessionDate >= weekStart) {
        totalSecondsThisWeek += dur;
      }
      if (sessionDate >= todayStart) {
        totalSecondsToday += dur;
      }

      // Group by Theme
      if (!themeMap[session.themeId]) {
        themeMap[session.themeId] = {
          id: session.theme.id,
          name: session.theme.name,
          color: session.theme.color,
          seconds: 0,
          sessionCount: 0,
        };
      }
      themeMap[session.themeId].seconds += dur;
      themeMap[session.themeId].sessionCount += 1;

      // Group by Project
      if (session.project) {
        const projKey = `${session.theme.name} / ${session.project.name}`;
        if (!projectMap[projKey]) {
          projectMap[projKey] = {
            name: session.project.name,
            themeName: session.theme.name,
            seconds: 0,
          };
        }
        projectMap[projKey].seconds += dur;
      }

      // Group by Day for Trend & Heatmap
      const dateKey = format(sessionDate, "yyyy-MM-dd");
      dailyMap[dateKey] = (dailyMap[dateKey] || 0) + dur;
    }

    // Top Theme
    let topTheme: { name: string; hours: number; seconds: number; color: string } | null = null;
    const themeDistribution = Object.values(themeMap)
      .map((t) => {
        const hours = Number((t.seconds / 3600).toFixed(1));
        const pct = totalSecondsAllTime > 0 ? Math.round((t.seconds / totalSecondsAllTime) * 100) : 0;
        return {
          id: t.id,
          name: t.name,
          color: t.color,
          hours,
          seconds: t.seconds,
          sessionCount: t.sessionCount,
          percentage: pct,
        };
      })
      .sort((a, b) => b.seconds - a.seconds);

    if (themeDistribution.length > 0) {
      topTheme = {
        name: themeDistribution[0].name,
        hours: themeDistribution[0].hours,
        seconds: themeDistribution[0].seconds,
        color: themeDistribution[0].color,
      };
    }

    // Project breakdown
    const projectDistribution = Object.values(projectMap)
      .map((p) => ({
        name: p.name,
        themeName: p.themeName,
        hours: Number((p.seconds / 3600).toFixed(1)),
        seconds: p.seconds,
      }))
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 8);

    // Calculate Streak
    let currentStreak = 0;
    let checkDate = todayStart;
    const todayHasSession = (dailyMap[format(checkDate, "yyyy-MM-dd")] || 0) > 0;
    if (todayHasSession) {
      currentStreak++;
      checkDate = subDays(checkDate, 1);
    } else {
      // Check if yesterday had a session to keep streak alive
      const yesterday = subDays(checkDate, 1);
      if ((dailyMap[format(yesterday, "yyyy-MM-dd")] || 0) > 0) {
        checkDate = yesterday;
      } else {
        checkDate = subDays(checkDate, 2);
      }
    }

    while (currentStreak > 0) {
      const key = format(checkDate, "yyyy-MM-dd");
      if ((dailyMap[key] || 0) > 0) {
        currentStreak++;
        checkDate = subDays(checkDate, 1);
      } else {
        break;
      }
    }

    // Daily Trend (Last 14 days)
    const dailyTrend = [];
    for (let i = 13; i >= 0; i--) {
      const d = subDays(now, i);
      const key = format(d, "yyyy-MM-dd");
      const sec = dailyMap[key] || 0;
      dailyTrend.push({
        date: key,
        label: format(d, "EEE d"),
        hours: Number((sec / 3600).toFixed(1)),
        seconds: sec,
      });
    }

    // Heatmap data (last 365 days)
    const heatmap = [];
    for (let i = 364; i >= 0; i--) {
      const d = subDays(now, i);
      const key = format(d, "yyyy-MM-dd");
      const sec = dailyMap[key] || 0;
      const hours = Number((sec / 3600).toFixed(1));
      let level = 0;
      if (sec > 0) level = 1;
      if (hours >= 1.5) level = 2;
      if (hours >= 3.0) level = 3;
      if (hours >= 5.0) level = 4;

      heatmap.push({
        date: key,
        hours,
        seconds: sec,
        level,
      });
    }

    return NextResponse.json({
      totalHoursAllTime: Number((totalSecondsAllTime / 3600).toFixed(1)),
      totalHoursThisWeek: Number((totalSecondsThisWeek / 3600).toFixed(1)),
      totalHoursToday: Number((totalSecondsToday / 3600).toFixed(1)),
      totalSecondsAllTime,
      totalSecondsThisWeek,
      totalSecondsToday,
      totalSessions: sessions.length,
      currentStreak,
      topTheme,
      themeDistribution,
      projectDistribution,
      dailyTrend,
      heatmap,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
