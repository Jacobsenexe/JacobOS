"use client";

import React, { useState, useEffect } from "react";
import { useTimer, ActiveThemeMeta, ActiveProjectMeta } from "@/context/TimerContext";
import { formatSecondsToDigital, formatSecondsToHuman } from "@/lib/utils";
import {
  Play,
  Pause,
  CheckCircle2,
  RotateCcw,
  BookOpen,
  Folder,
  Coffee,
  Plus,
  Sliders,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function FocusTimerPage() {
  const {
    isRunning,
    isPaused,
    elapsedSeconds,
    selectedTheme,
    selectedProject,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopAndReset,
    openFinishModal,
    breakIntervalMins,
    setBreakIntervalMins,
  } = useTimer();

  const [themes, setThemes] = useState<any[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Load available themes and projects
  useEffect(() => {
    fetch("/api/themes")
      .then((res) => res.json())
      .then((data) => {
        setThemes(data);
        if (data.length > 0 && !selectedTheme) {
          setSelectedThemeId(data[0].id);
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [selectedTheme]);

  // Sync selected theme if already running
  useEffect(() => {
    if (selectedTheme) {
      setSelectedThemeId(selectedTheme.id);
      if (selectedProject) setSelectedProjectId(selectedProject.id);
    }
  }, [selectedTheme, selectedProject]);

  const activeThemeObj = themes.find((t) => t.id === selectedThemeId);
  const activeProjects = activeThemeObj?.projects || [];

  const handleStart = () => {
    if (!activeThemeObj) return;
    const proj = activeProjects.find((p: any) => p.id === selectedProjectId) || null;
    startTimer(
      {
        id: activeThemeObj.id,
        name: activeThemeObj.name,
        color: activeThemeObj.color,
        icon: activeThemeObj.icon,
      },
      proj ? { id: proj.id, name: proj.name } : null
    );
  };

  const handleReset = () => {
    if (confirm("Reset current focus timer? Time will not be saved.")) {
      stopAndReset();
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-8">
      {/* Header Info */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-100 border border-border text-xs text-zinc-400 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>Reverse Timeblocking Engine</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl tracking-tight">
          Focus & Learn Stopwatch
        </h1>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          Start at zero, focus deeply on your chosen theme, and log your empirical time when done.
        </p>
      </div>

      {/* Main Timer Display Card */}
      <div className="p-8 sm:p-12 rounded-3xl bg-surface-100 border border-border shadow-2xl relative overflow-hidden flex flex-col items-center">
        {/* Ambient Glow */}
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none transition-all duration-700"
          style={{ backgroundColor: selectedTheme?.color || activeThemeObj?.color || "var(--accent)" }}
        />

        {/* Focus Target Badge */}
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-surface-50 border border-border z-10 mb-8">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: selectedTheme?.color || activeThemeObj?.color || "#6366f1" }}
          />
          <span className="text-xs font-semibold text-foreground">
            {selectedTheme?.name || activeThemeObj?.name || "No Theme Selected"}
          </span>
          {(selectedProject || selectedProjectId) && (
            <span className="text-xs text-zinc-400 font-mono pl-1 border-l border-border">
              {selectedProject?.name ||
                activeProjects.find((p: any) => p.id === selectedProjectId)?.name}
            </span>
          )}
        </div>

        {/* Digital Time Readout */}
        <div className="z-10 text-center my-4">
          <div className="text-6xl sm:text-8xl md:text-9xl font-mono font-bold text-foreground tracking-tighter">
            {formatSecondsToDigital(elapsedSeconds)}
          </div>
          <div className="text-sm font-mono text-zinc-400 mt-3">
            {isRunning ? (
              <span className="flex items-center justify-center gap-2 text-accent">
                <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
                {isPaused ? "Timer Paused" : "Session in Progress"}
              </span>
            ) : (
              <span>Ready to start</span>
            )}
          </div>
        </div>

        {/* Timer Control Buttons */}
        <div className="flex items-center gap-4 mt-8 z-10">
          {!isRunning ? (
            <button
              onClick={handleStart}
              disabled={!activeThemeObj}
              className="flex items-center gap-2 px-8 py-3.5 text-sm font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-2xl shadow-glow transition-all disabled:opacity-40"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Learning</span>
            </button>
          ) : (
            <>
              {/* Pause / Resume */}
              <button
                onClick={isPaused ? resumeTimer : pauseTimer}
                className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-foreground bg-surface-200 hover:bg-surface-300 rounded-2xl transition-colors"
              >
                {isPaused ? (
                  <>
                    <Play className="w-4 h-4 fill-current text-accent" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 text-zinc-400" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              {/* Finish Session */}
              <button
                onClick={openFinishModal}
                className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-2xl shadow-glow-sm transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish & Log</span>
              </button>

              {/* Reset */}
              <button
                onClick={handleReset}
                className="p-3 text-zinc-500 hover:text-red-400 hover:bg-surface-200 rounded-2xl transition-colors"
                title="Discard session"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Target Selection & Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Choose Theme & Project */}
        <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-accent" />
              <span>Choose Theme & Project</span>
            </h3>
            <Link
              href="/themes"
              className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Manage
            </Link>
          </div>

          {loading ? (
            <div className="text-xs text-zinc-500">Loading themes...</div>
          ) : themes.length === 0 ? (
            <div className="p-4 rounded-xl bg-surface-50 border border-border text-center text-xs text-zinc-400">
              <p>No themes found yet.</p>
              <Link
                href="/themes"
                className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground font-semibold"
              >
                Create your first Theme
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Active Theme</label>
                <select
                  value={selectedThemeId}
                  onChange={(e) => {
                    setSelectedThemeId(e.target.value);
                    setSelectedProjectId("");
                  }}
                  disabled={isRunning}
                  className="w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent disabled:opacity-60"
                >
                  {themes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Specific Project / Subtopic</label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  disabled={isRunning || activeProjects.length === 0}
                  className="w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent disabled:opacity-60"
                >
                  <option value="">(None - General Theme Focus)</option>
                  {activeProjects.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Break Reminders Configuration */}
        <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Coffee className="w-4 h-4 text-accent" />
              <span>Break Interval Reminder</span>
            </h3>
            <span className="text-xs font-mono text-zinc-400">Every {breakIntervalMins}m</span>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            JacobOS notifies you automatically when your focus block hits your selected threshold so you can take a stretch break before burning out.
          </p>

          <div className="flex items-center gap-2 pt-2">
            {[25, 45, 50, 60, 90].map((mins) => (
              <button
                key={mins}
                onClick={() => setBreakIntervalMins(mins)}
                className={`flex-1 py-2 text-xs font-mono font-medium rounded-xl border transition-all ${
                  breakIntervalMins === mins
                    ? "bg-accent/10 border-accent text-accent shadow-glow-sm"
                    : "bg-surface-50 border-border text-zinc-400 hover:text-foreground hover:bg-surface-200"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
