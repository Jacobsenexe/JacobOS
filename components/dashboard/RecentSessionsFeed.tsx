"use client";

import React, { useState } from "react";
import { formatSecondsToHuman, formatSecondsToDigital } from "@/lib/utils";
import { Clock, Trash2, Calendar, FileText } from "lucide-react";
import { format } from "date-fns";

interface SessionItem {
  id: string;
  theme: {
    id: string;
    name: string;
    color: string;
  };
  project?: {
    id: string;
    name: string;
  } | null;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  notes?: string | null;
}

interface RecentSessionsProps {
  sessions: SessionItem[];
  onSessionDeleted?: () => void;
}

export function RecentSessionsFeed({ sessions, onSessionDeleted }: RecentSessionsProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this recorded session?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      if (res.ok && onSessionDeleted) {
        onSessionDeleted();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingId(null);
    }
  };

  if (sessions.length === 0) return null;

  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Recent Focus Sessions</h3>
          <p className="text-xs text-zinc-400">Chronological history of completed reverse timeblocks</p>
        </div>
      </div>

      <div className="space-y-3">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-50 border border-border hover:border-zinc-700 transition-colors gap-3"
          >
            <div className="flex items-start gap-3">
              <span
                className="w-3 h-3 rounded-full mt-1 shrink-0"
                style={{ backgroundColor: session.theme.color }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {session.theme.name}
                  </span>
                  {session.project && (
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded-md bg-surface-200 text-zinc-400">
                      {session.project.name}
                    </span>
                  )}
                </div>

                {session.notes && (
                  <p className="text-xs text-zinc-300 mt-1 flex items-center gap-1.5 line-clamp-2">
                    <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    {session.notes}
                  </p>
                )}

                <div className="flex items-center gap-3 text-[11px] text-zinc-500 mt-1.5 font-mono">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(session.startedAt), "MMM d, yyyy • HH:mm")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
              <div className="text-right">
                <div className="text-sm font-mono font-bold text-accent">
                  {formatSecondsToHuman(session.durationSec)}
                </div>
                <div className="text-[10px] font-mono text-zinc-500">
                  {formatSecondsToDigital(session.durationSec)}
                </div>
              </div>

              <button
                onClick={() => handleDelete(session.id)}
                disabled={deletingId === session.id}
                className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Delete session"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
