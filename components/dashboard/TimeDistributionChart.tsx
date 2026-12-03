"use client";

import React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from "recharts";
import { formatSecondsToHuman, formatAxisDuration } from "@/lib/utils";

interface ThemeItem {
  id: string;
  name: string;
  color: string;
  hours: number;
  seconds: number;
  percentage: number;
}

interface ProjectItem {
  name: string;
  themeName: string;
  hours: number;
  seconds: number;
}

interface TimeDistributionProps {
  themeDistribution: ThemeItem[];
  projectDistribution: ProjectItem[];
  totalSeconds?: number;
}

export function TimeDistributionChart({
  themeDistribution,
  projectDistribution,
  totalSeconds,
}: TimeDistributionProps) {
  if (themeDistribution.length === 0) {
    return null;
  }

  const computedTotalSeconds =
    totalSeconds ?? themeDistribution.reduce((acc, t) => acc + t.seconds, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Theme Breakdown Donut */}
      <div className="p-6 rounded-2xl bg-surface-100 border border-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Time by Theme</h3>
            <p className="text-xs text-zinc-400">Total time invested per knowledge domain</p>
          </div>
        </div>

        <div className="relative h-64 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={themeDistribution}
                dataKey="seconds"
                nameKey="name"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                stroke="none"
              >
                {themeDistribution.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as ThemeItem;
                    return (
                      <div className="p-2.5 rounded-xl bg-surface-50 border border-border text-xs shadow-xl font-mono">
                        <div className="font-semibold text-foreground flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: data.color }} />
                          {data.name}
                        </div>
                        <div className="text-zinc-400 mt-1">
                          {formatSecondsToHuman(data.seconds)} ({data.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-mono">Total</span>
            <span className="text-xs sm:text-sm font-mono font-bold text-foreground mt-0.5 max-w-[110px] truncate">
              {formatSecondsToHuman(computedTotalSeconds)}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-2.5">
          {themeDistribution.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-200/50 text-xs"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
              <span className="font-medium text-foreground">{t.name}</span>
              <span className="text-zinc-400 font-mono">
                {formatSecondsToHuman(t.seconds)} ({t.percentage}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Project Breakdown Bar */}
      <div className="p-6 rounded-2xl bg-surface-100 border border-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Top Projects & Topics</h3>
            <p className="text-xs text-zinc-400">Time dedicated to specific sub-projects</p>
          </div>
        </div>

        {projectDistribution.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-xs text-zinc-500">
            <span>No specific projects logged yet.</span>
            <span className="mt-1">Add sub-projects to your themes to see itemized breakdowns.</span>
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={projectDistribution}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  stroke="#52525b"
                  fontSize={11}
                  tickFormatter={(val) => formatAxisDuration(Number(val))}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#71717a"
                  fontSize={11}
                  width={90}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as ProjectItem;
                      return (
                        <div className="p-2.5 rounded-xl bg-surface-50 border border-border text-xs shadow-xl font-mono">
                          <div className="font-semibold text-foreground">{data.name}</div>
                          <div className="text-zinc-400 mt-1">Theme: {data.themeName}</div>
                          <div className="text-accent mt-0.5">{formatSecondsToHuman(data.seconds)} invested</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="seconds" fill="var(--accent)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
