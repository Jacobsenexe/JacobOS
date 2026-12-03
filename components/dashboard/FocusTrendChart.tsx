"use client";

import React from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { formatSecondsToHuman, formatAxisDuration } from "@/lib/utils";

interface TrendItem {
  date: string;
  label: string;
  hours: number;
  seconds: number;
}

interface FocusTrendChartProps {
  data: TrendItem[];
}

export function FocusTrendChart({ data }: FocusTrendChartProps) {
  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Daily Focus Trend</h3>
          <p className="text-xs text-zinc-400">Time invested per day over the last 14 days</p>
        </div>
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <XAxis dataKey="label" stroke="#52525b" fontSize={11} tickLine={false} />
            <YAxis
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              tickFormatter={(v) => formatAxisDuration(Number(v))}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as TrendItem;
                  return (
                    <div className="p-2.5 rounded-xl bg-surface-50 border border-border text-xs shadow-xl font-mono">
                      <div className="font-semibold text-foreground">{item.date}</div>
                      <div className="text-accent mt-1">{formatSecondsToHuman(item.seconds)} focused</div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="seconds" fill="var(--accent)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
