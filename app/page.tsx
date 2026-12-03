"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { KPICards } from "@/components/dashboard/KPICards";
import { TimeDistributionChart } from "@/components/dashboard/TimeDistributionChart";
import { FocusTrendChart } from "@/components/dashboard/FocusTrendChart";
import { ConsistencyHeatmap } from "@/components/dashboard/ConsistencyHeatmap";
import { RecentSessionsFeed } from "@/components/dashboard/RecentSessionsFeed";
import { EmptyDashboardState } from "@/components/dashboard/EmptyDashboardState";
import { Timer, Plus, RefreshCw } from "lucide-react";

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [analyticsRes, sessionsRes] = await Promise.all([
        fetch("/api/analytics"),
        fetch("/api/sessions?limit=8"),
      ]);

      if (analyticsRes.ok) {
        const aData = await analyticsRes.json();
        setAnalytics(aData);
      }
      if (sessionsRes.ok) {
        const sData = await sessionsRes.json();
        setRecentSessions(sData);
      }
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-zinc-500 font-mono">Loading JacobOS telemetry...</span>
        </div>
      </div>
    );
  }

  const hasSessions = analytics && analytics.totalSessions > 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold text-foreground tracking-tight">Overview & Analytics</h2>
          <p className="text-xs text-zinc-400">
            Empirical telemetry on your focus, knowledge domains, and reverse timeblocks
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-zinc-400 hover:text-foreground bg-surface-100 border border-border rounded-xl hover:border-zinc-700 transition-colors"
            title="Refresh statistics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            href="/timer"
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-xl shadow-glow-sm transition-all"
          >
            <Timer className="w-4 h-4" />
            <span>Start Focus Session</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      {analytics && (
        <KPICards
          totalHoursAllTime={analytics.totalHoursAllTime}
          totalHoursThisWeek={analytics.totalHoursThisWeek}
          totalHoursToday={analytics.totalHoursToday}
          totalSecondsAllTime={analytics.totalSecondsAllTime ?? 0}
          totalSecondsThisWeek={analytics.totalSecondsThisWeek ?? 0}
          totalSecondsToday={analytics.totalSecondsToday ?? 0}
          currentStreak={analytics.currentStreak}
          totalSessions={analytics.totalSessions}
          topTheme={analytics.topTheme}
        />
      )}

      {/* Main Body */}
      {!hasSessions ? (
        <EmptyDashboardState />
      ) : (
        <div className="space-y-6">
          {/* Charts: Distribution by Theme & Project */}
          <TimeDistributionChart
            themeDistribution={analytics.themeDistribution || []}
            projectDistribution={analytics.projectDistribution || []}
            totalSeconds={analytics.totalSecondsAllTime}
          />

          {/* Daily Trend & Heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FocusTrendChart data={analytics.dailyTrend || []} />
            <ConsistencyHeatmap data={analytics.heatmap || []} />
          </div>

          {/* Recent Sessions */}
          <RecentSessionsFeed
            sessions={recentSessions}
            onSessionDeleted={loadData}
          />
        </div>
      )}
    </div>
  );
}
