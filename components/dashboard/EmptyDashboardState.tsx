"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Layers, Timer, Calendar, ArrowRight, CheckCircle2 } from "lucide-react";

export function EmptyDashboardState() {
  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Hero Welcome */}
      <div className="p-8 rounded-3xl bg-surface-100 border border-border shadow-glow text-center relative overflow-hidden">
        <div className="inline-flex p-3 rounded-2xl bg-accent/10 border border-accent/20 text-accent mb-4">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground tracking-tight sm:text-2xl">
          Welcome to JacobOS
        </h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-lg mx-auto">
          Your personal life operating system for deep learning, focus tracking, and reversed timeblocking.
        </p>

        {/* Quick Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8 text-left">
          {/* Step 1 */}
          <Link
            href="/themes"
            className="group p-5 rounded-2xl bg-surface-50 border border-border hover:border-accent/40 transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-surface-200 flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
            <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">Step 1</div>
            <h4 className="text-sm font-semibold text-foreground mt-1 group-hover:text-accent transition-colors flex items-center gap-1.5">
              Create Themes <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </h4>
            <p className="text-xs text-zinc-400 mt-1">
              Add your knowledge domains (e.g., Rust, System Design, AI, Web Dev).
            </p>
          </Link>

          {/* Step 2 */}
          <Link
            href="/timer"
            className="group p-5 rounded-2xl bg-surface-50 border border-border hover:border-accent/40 transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-surface-200 flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
              <Timer className="w-4 h-4" />
            </div>
            <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">Step 2</div>
            <h4 className="text-sm font-semibold text-foreground mt-1 group-hover:text-accent transition-colors flex items-center gap-1.5">
              Start Focus Timer <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </h4>
            <p className="text-xs text-zinc-400 mt-1">
              Pick a theme, track time from 00:00:00, and save your accomplishments.
            </p>
          </Link>

          {/* Step 3 */}
          <Link
            href="/settings"
            className="group p-5 rounded-2xl bg-surface-50 border border-border hover:border-accent/40 transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-surface-200 flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">Step 3</div>
            <h4 className="text-sm font-semibold text-foreground mt-1 group-hover:text-accent transition-colors flex items-center gap-1.5">
              Connect Calendar <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </h4>
            <p className="text-xs text-zinc-400 mt-1">
              Link Google Calendar so your Notion Calendar events show up next to your focus blocks.
            </p>
          </Link>
        </div>
      </div>

      {/* How Reversed Timeblocking Works */}
      <div className="mt-8 p-6 rounded-2xl bg-surface-100/60 border border-border">
        <h4 className="text-xs font-mono text-accent uppercase tracking-wider flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> How Reversed Timeblocking Works
        </h4>
        <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
          Instead of locking yourself into an unrealistic rigid forward calendar schedule, reversed timeblocking lets you choose what theme you want to learn right now, start the stopwatch from 0 seconds, and focus without friction. When you conclude, JacobOS logs your exact time investment into your analytics dashboard, building an empirical record of where your energy goes.
        </p>
      </div>
    </div>
  );
}
