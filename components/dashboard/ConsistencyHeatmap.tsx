"use client";

import React from "react";
import { formatSecondsToHuman } from "@/lib/utils";

interface HeatmapCell {
  date: string;
  hours: number;
  seconds: number;
  level: number;
}

interface ConsistencyHeatmapProps {
  data: HeatmapCell[];
}

export function ConsistencyHeatmap({ data }: ConsistencyHeatmapProps) {
  // Map level to background color classes
  const getCellColor = (level: number) => {
    switch (level) {
      case 1:
        return "bg-accent/30 hover:border-accent";
      case 2:
        return "bg-accent/60 hover:border-accent";
      case 3:
        return "bg-accent/80 hover:border-accent";
      case 4:
        return "bg-accent shadow-glow-sm hover:border-white";
      default:
        return "bg-surface-200/50 hover:border-zinc-600";
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Consistency Heatmap</h3>
          <p className="text-xs text-zinc-400">Daily focus blocks across the past 365 days</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <span>Less</span>
          <div className="flex gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-surface-200/50" />
            <span className="w-2.5 h-2.5 rounded-sm bg-accent/30" />
            <span className="w-2.5 h-2.5 rounded-sm bg-accent/60" />
            <span className="w-2.5 h-2.5 rounded-sm bg-accent/80" />
            <span className="w-2.5 h-2.5 rounded-sm bg-accent shadow-glow-sm" />
          </div>
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-grid grid-rows-7 grid-flow-col gap-1 min-w-[680px]">
          {data.map((cell) => (
            <div
              key={cell.date}
              className={`w-3 h-3 rounded-xs border border-transparent transition-all cursor-pointer ${getCellColor(
                cell.level
              )}`}
              title={`${cell.date}: ${formatSecondsToHuman(cell.seconds)} focused`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
