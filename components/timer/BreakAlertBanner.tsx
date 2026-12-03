"use client";

import React from "react";
import { useTimer } from "@/context/TimerContext";
import { Coffee, Play, X, Bell } from "lucide-react";

export function BreakAlertBanner() {
  const { breakReminderActive, dismissBreakReminder, pauseTimer, breakIntervalMins, isPaused } = useTimer();

  if (!breakReminderActive) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-surface-100 border border-accent/40 rounded-2xl shadow-glow p-4 animate-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-accent/20 text-accent shrink-0">
          <Coffee className="w-5 h-5 animate-bounce" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              Break Time Reminder
            </h4>
            <button
              onClick={dismissBreakReminder}
              className="text-zinc-400 hover:text-foreground p-1 rounded-md transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-zinc-300 mt-1">
            You've been in deep focus for {breakIntervalMins} minutes! Stand up, stretch, and rest your eyes.
          </p>
          <div className="flex items-center gap-2 mt-3">
            {!isPaused ? (
              <button
                onClick={() => {
                  pauseTimer();
                  dismissBreakReminder();
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-accent text-accent-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                Pause for Break
              </button>
            ) : (
              <span className="text-xs text-amber-400 font-medium">Timer is paused</span>
            )}
            <button
              onClick={dismissBreakReminder}
              className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-foreground bg-surface-200 rounded-lg transition-colors"
            >
              Keep Focusing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
