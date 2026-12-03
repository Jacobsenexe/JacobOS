"use client";

import React, { useState } from "react";
import { useTimer } from "@/context/TimerContext";
import { formatSecondsToDigital, formatSecondsToHuman } from "@/lib/utils";
import { CheckCircle2, Trash2, X, Sparkles, Clock, Folder } from "lucide-react";

interface FinishSessionModalProps {
  onSessionSaved?: () => void;
}

export function FinishSessionModal({ onSessionSaved }: FinishSessionModalProps) {
  const {
    isFinishModalOpen,
    closeFinishModal,
    selectedTheme,
    selectedProject,
    elapsedSeconds,
    sessionStartTime,
    stopAndReset,
    resumeTimer,
  } = useTimer();

  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  if (!isFinishModalOpen || !selectedTheme) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const now = new Date();
      const started = sessionStartTime || new Date(now.getTime() - elapsedSeconds * 1000);

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          themeId: selectedTheme.id,
          projectId: selectedProject?.id || null,
          startedAt: started.toISOString(),
          endedAt: now.toISOString(),
          durationSec: elapsedSeconds,
          notes: notes.trim() || null,
        }),
      });

      if (res.ok) {
        stopAndReset();
        if (onSessionSaved) onSessionSaved();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to save session");
      }
    } catch (e: any) {
      alert("Error saving session: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    if (confirm("Are you sure you want to discard this focus session? It will not be logged.")) {
      stopAndReset();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-surface-100 border border-border rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border bg-surface-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-accent/10 text-accent">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Session Completed</h2>
              <p className="text-xs text-zinc-400">Save your progress to the Reverse Timeblocking analytics</p>
            </div>
          </div>
          <button
            onClick={() => {
              closeFinishModal();
              resumeTimer();
            }}
            className="p-1.5 text-zinc-400 hover:text-foreground rounded-lg hover:bg-surface-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Stats Highlight */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface-50 border border-border">
            <div>
              <span className="text-xs text-zinc-400 flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" /> Time Invested
              </span>
              <div className="text-2xl font-mono font-bold text-foreground">
                {formatSecondsToDigital(elapsedSeconds)}
              </div>
              <div className="text-xs text-zinc-500 font-mono mt-0.5">
                ({formatSecondsToHuman(elapsedSeconds)})
              </div>
            </div>

            <div>
              <span className="text-xs text-zinc-400 flex items-center gap-1.5 mb-1">
                <Folder className="w-3.5 h-3.5 text-zinc-400" /> Focus Target
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: selectedTheme.color }}
                />
                <span className="text-sm font-semibold text-foreground truncate">
                  {selectedTheme.name}
                </span>
              </div>
              {selectedProject && (
                <div className="text-xs text-zinc-400 mt-1 pl-4.5 truncate">
                  ↳ {selectedProject.name}
                </div>
              )}
            </div>
          </div>

          {/* Reflection Notes */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300 flex items-center justify-between">
              <span>Session Reflection / Accomplishments</span>
              <span className="text-zinc-500 font-normal">Optional</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you learn or accomplish during this focus block? (e.g. read chapter 4, fixed authentication bug, drafted architecture)"
              className="w-full h-28 px-3.5 py-2.5 text-sm bg-surface-50 border border-border rounded-xl text-foreground placeholder-zinc-500 focus:outline-none focus:border-accent transition-colors resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface-50">
          <button
            type="button"
            onClick={handleDiscard}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Discard
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                closeFinishModal();
                resumeTimer();
              }}
              className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-foreground hover:bg-surface-200 rounded-lg transition-colors"
            >
              Resume Timer
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-lg shadow-glow-sm transition-all disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Session"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
