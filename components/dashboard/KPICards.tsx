"use client";

import React from "react";
import { Clock, Flame, BookOpen, CheckCircle2 } from "lucide-react";
import { formatSecondsToHuman } from "@/lib/utils";

interface KPICardsProps {
  totalHoursAllTime: number;
  totalHoursThisWeek: number;
  totalHoursToday: number;
  totalSecondsAllTime: number;
  totalSecondsThisWeek: number;
  totalSecondsToday: number;
  currentStreak: number;
  totalSessions: number;
  topTheme: { name: string; hours: number; seconds: number; color: string } | null;
}

export function KPICards({
  totalSecondsAllTime,
  totalSecondsThisWeek,
  totalSecondsToday,
  currentStreak,
  totalSessions,
  topTheme,
}: KPICardsProps) {
  const cards = [
    {
      title: "Total Focus Time",
      value: formatSecondsToHuman(totalSecondsAllTime),
      subtitle: `${formatSecondsToHuman(totalSecondsThisWeek)} this week • ${formatSecondsToHuman(totalSecondsToday)} today`,
      icon: Clock,
      accentColor: "var(--accent)",
    },
    {
      title: "Focus Streak",
      value: `${currentStreak} ${currentStreak === 1 ? "day" : "days"}`,
      subtitle: currentStreak > 0 ? "Daily consistency active" : "Start a session to build streak",
      icon: Flame,
      accentColor: "#f97316",
    },
    {
      title: "Top Learning Theme",
      value: topTheme ? topTheme.name : "None yet",
      subtitle: topTheme ? `${formatSecondsToHuman(topTheme.seconds)} invested` : "Log sessions to rank themes",
      icon: BookOpen,
      accentColor: topTheme?.color || "#6366f1",
    },
    {
      title: "Completed Blocks",
      value: `${totalSessions}`,
      subtitle: `${totalSessions} reverse timeblock sessions`,
      icon: CheckCircle2,
      accentColor: "#10b981",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className="p-5 rounded-2xl bg-surface-100 border border-border hover:border-zinc-700 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">{c.title}</span>
              <div
                className="p-2 rounded-xl bg-surface-200"
                style={{ color: c.accentColor }}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-xl xl:text-2xl font-mono font-bold text-foreground tracking-tight">
              {c.value}
            </div>
            <div className="mt-1 text-xs text-zinc-500 truncate">{c.subtitle}</div>
          </div>
        );
      })}
    </div>
  );
}
