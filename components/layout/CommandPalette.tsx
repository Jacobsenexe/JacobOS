"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTimer } from "@/context/TimerContext";
import { useTheme } from "@/context/ThemeContext";
import {
  Search,
  LayoutDashboard,
  Timer,
  Calendar,
  Layers,
  Settings,
  Palette,
  Play,
  CheckCircle2,
  X,
  Sparkles,
} from "lucide-react";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { themes, setThemeId } = useTheme();
  const { isRunning, isPaused, resumeTimer, pauseTimer, openFinishModal } = useTimer();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // trigger toggle handled by parent
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNavigate = (path: string) => {
    router.push(path);
    onClose();
  };

  const commandItems = [
    {
      group: "Navigation",
      items: [
        { label: "Go to Dashboard", icon: LayoutDashboard, action: () => handleNavigate("/") },
        { label: "Go to Focus Timer", icon: Timer, action: () => handleNavigate("/timer") },
        { label: "Go to Calendar", icon: Calendar, action: () => handleNavigate("/calendar") },
        { label: "Go to Themes & Projects", icon: Layers, action: () => handleNavigate("/themes") },
        { label: "Go to Settings", icon: Settings, action: () => handleNavigate("/settings") },
      ],
    },
    ...(isRunning
      ? [
          {
            group: "Active Session",
            items: [
              {
                label: isPaused ? "Resume Focus Timer" : "Pause Focus Timer",
                icon: Play,
                action: () => {
                  if (isPaused) resumeTimer();
                  else pauseTimer();
                  onClose();
                },
              },
              {
                label: "Finish Session & Save Notes",
                icon: CheckCircle2,
                action: () => {
                  openFinishModal();
                  onClose();
                },
              },
            ],
          },
        ]
      : []),
    {
      group: "Switch Theme",
      items: themes.map((t) => ({
        label: `Theme: ${t.name}`,
        icon: Palette,
        action: () => {
          setThemeId(t.id);
          onClose();
        },
      })),
    },
  ];

  const filteredGroups = commandItems
    .map((grp) => ({
      ...grp,
      items: grp.items.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
      ),
    }))
    .filter((grp) => grp.items.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-surface-100 border border-border rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Search Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-border bg-surface-50">
          <Search className="w-4 h-4 text-zinc-400 mr-3" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder-zinc-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {filteredGroups.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">No commands found.</div>
          ) : (
            filteredGroups.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="px-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  {grp.group}
                </div>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-zinc-300 hover:text-foreground hover:bg-surface-200 transition-colors text-left"
                    >
                      <Icon className="w-4 h-4 text-accent" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-border bg-surface-50 flex items-center justify-between text-[11px] text-zinc-500">
          <span>Navigation and commands</span>
          <div className="flex items-center gap-2">
            <span>Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
