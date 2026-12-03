"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useTimer } from "@/context/TimerContext";
import { useTheme } from "@/context/ThemeContext";
import { formatSecondsToDigital } from "@/lib/utils";
import { Play, Pause, CheckCircle2, Command, Palette } from "lucide-react";

interface HeaderProps {
  onOpenCommandPalette: () => void;
}

export function Header({ onOpenCommandPalette }: HeaderProps) {
  const pathname = usePathname();
  const { currentTheme } = useTheme();
  const { isRunning, isPaused, elapsedSeconds, selectedTheme, pauseTimer, resumeTimer, openFinishModal } = useTimer();

  const getPageTitle = () => {
    switch (pathname) {
      case "/":
        return "Dashboard";
      case "/timer":
        return "Focus Timer (Reverse Timeblocking)";
      case "/calendar":
        return "Calendar & Schedule";
      case "/themes":
        return "Themes & Knowledge Domains";
      case "/settings":
        return "System Settings";
      default:
        return "JacobOS";
    }
  };

  return (
    <header className="h-16 px-6 border-b border-border bg-surface-50 flex items-center justify-between shrink-0">
      {/* Title */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-semibold text-foreground tracking-tight">{getPageTitle()}</h1>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Active Timer Pill */}
        {isRunning && selectedTheme && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-100 border border-border shadow-glow-sm">
            <span
              className="w-2 h-2 rounded-full animate-ping"
              style={{ backgroundColor: selectedTheme.color }}
            />
            <span className="text-xs font-medium text-foreground max-w-[120px] truncate">
              {selectedTheme.name}
            </span>
            <span className="text-xs font-mono font-bold text-accent">
              {formatSecondsToDigital(elapsedSeconds)}
            </span>

            <div className="flex items-center gap-1 pl-1 border-l border-border">
              <button
                onClick={isPaused ? resumeTimer : pauseTimer}
                className="p-1 rounded text-zinc-400 hover:text-foreground hover:bg-surface-200 transition-colors"
                title={isPaused ? "Resume focus" : "Pause timer"}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={openFinishModal}
                className="p-1 rounded text-accent hover:opacity-80 hover:bg-accent/10 transition-colors"
                title="Finish session & log notes"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Command Palette Trigger */}
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-400 bg-surface-100 border border-border hover:border-zinc-700 hover:text-foreground rounded-lg transition-colors"
        >
          <Command className="w-3.5 h-3.5 text-zinc-500" />
          <span>Quick actions</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 bg-surface-200 border border-border rounded">
            ⌘K
          </kbd>
        </button>

        {/* Current Theme Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-100 border border-border text-xs text-zinc-400">
          <Palette className="w-3.5 h-3.5 text-accent" />
          <span className="text-[11px] font-medium">{currentTheme.name}</span>
        </div>
      </div>
    </header>
  );
}
