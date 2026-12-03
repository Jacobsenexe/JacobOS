"use client";

import React, { useState, useEffect } from "react";
import { formatSecondsToHuman } from "@/lib/utils";
import {
  Layers,
  Plus,
  Trash2,
  FolderPlus,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  BookOpen,
  X,
  CheckCircle2,
} from "lucide-react";

export default function ThemesPage() {
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [activeThemeForProject, setActiveThemeForProject] = useState<any | null>(null);

  // New Theme Form
  const [themeName, setThemeName] = useState("");
  const [themeDesc, setThemeDesc] = useState("");
  const [themeColor, setThemeColor] = useState("#6366f1");

  // New Project Form
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");

  const loadThemes = async () => {
    try {
      const res = await fetch("/api/themes");
      if (res.ok) {
        const data = await res.json();
        setThemes(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!themeName.trim()) return;

    try {
      const res = await fetch("/api/themes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: themeName.trim(),
          description: themeDesc.trim() || null,
          color: themeColor,
        }),
      });

      if (res.ok) {
        setThemeName("");
        setThemeDesc("");
        setIsThemeModalOpen(false);
        loadThemes();
      }
    } catch (e: any) {
      alert("Error creating theme: " + e.message);
    }
  };

  const handleDeleteTheme = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to delete theme "${name}"? All associated projects and focus session logs will also be deleted.`
      )
    )
      return;

    try {
      const res = await fetch(`/api/themes/${id}`, { method: "DELETE" });
      if (res.ok) loadThemes();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim() || !activeThemeForProject) return;

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: projectName.trim(),
          description: projectDesc.trim() || null,
          themeId: activeThemeForProject.id,
        }),
      });

      if (res.ok) {
        setProjectName("");
        setProjectDesc("");
        setIsProjectModalOpen(false);
        loadThemes();
      }
    } catch (e: any) {
      alert("Error creating project: " + e.message);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) loadThemes();
    } catch (e) {
      console.error(e);
    }
  };

  const paletteColors = [
    "#6366f1", // Indigo
    "#3b82f6", // Blue
    "#06b6d4", // Cyan
    "#10b981", // Emerald
    "#eab308", // Yellow
    "#f97316", // Orange
    "#ec4899", // Pink
    "#8b5cf6", // Purple
    "#94a3b8", // Slate
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-accent" />
            <span>Themes & Knowledge Domains</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Define your high-level learning themes (e.g. AI Engineering, Rust) and sub-projects
          </p>
        </div>

        <button
          onClick={() => setIsThemeModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-xl shadow-glow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Theme</span>
        </button>
      </div>

      {/* Themes List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-zinc-500 font-mono">Loading themes...</div>
      ) : themes.length === 0 ? (
        <div className="p-12 rounded-3xl bg-surface-100 border border-border text-center space-y-4">
          <div className="inline-flex p-3 rounded-2xl bg-accent/10 text-accent">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No Knowledge Themes Yet</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Themes are your primary areas of study and work. Create your first theme to begin tracking focus time.
          </p>
          <button
            onClick={() => setIsThemeModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent rounded-xl shadow-glow-sm"
          >
            Create First Theme
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {themes.map((theme) => (
            <div
              key={theme.id}
              className="p-6 rounded-2xl bg-surface-100 border border-border hover:border-zinc-700 transition-colors flex flex-col justify-between"
            >
              <div>
                {/* Theme Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: theme.color }}
                    />
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{theme.name}</h3>
                      {theme.description && (
                        <p className="text-xs text-zinc-400 mt-0.5">{theme.description}</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTheme(theme.id, theme.name)}
                    className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Delete Theme"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Theme Stats */}
                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-border/60 text-xs font-mono text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    <span>{formatSecondsToHuman(theme.totalDurationSec)} invested</span>
                  </span>
                  <span>•</span>
                  <span>{theme.sessionCount} sessions</span>
                </div>

                {/* Sub-Projects List */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
                    <span>Projects & Subtopics ({theme.projects.length})</span>
                    <button
                      onClick={() => {
                        setActiveThemeForProject(theme);
                        setIsProjectModalOpen(true);
                      }}
                      className="text-accent hover:underline flex items-center gap-1 text-[11px]"
                    >
                      <Plus className="w-3 h-3" /> Add Project
                    </button>
                  </div>

                  {theme.projects.length === 0 ? (
                    <div className="text-[11px] text-zinc-500 italic p-2 bg-surface-50 rounded-lg border border-border/40">
                      No sub-projects added yet.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {theme.projects.map((proj: any) => (
                        <div
                          key={proj.id}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-surface-50 border border-border/40 text-xs text-zinc-300"
                        >
                          <span className="font-mono">{proj.name}</span>
                          <button
                            onClick={() => handleDeleteProject(proj.id)}
                            className="text-zinc-500 hover:text-red-400 p-1 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE THEME MODAL */}
      {isThemeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-surface-100 border border-border rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-50">
              <h3 className="text-sm font-semibold text-foreground">Create Knowledge Theme</h3>
              <button
                onClick={() => setIsThemeModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-foreground rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTheme} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Theme Name</label>
                <input
                  autoFocus
                  type="text"
                  value={themeName}
                  onChange={(e) => setThemeName(e.target.value)}
                  placeholder="e.g. Distributed Systems, Rust, Machine Learning"
                  required
                  className="w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">
                  Description <span className="text-zinc-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={themeDesc}
                  onChange={(e) => setThemeDesc(e.target.value)}
                  placeholder="Key milestones, reading list, or curriculum"
                  className="w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1.5">Theme Color</label>
                <div className="flex items-center gap-2">
                  {paletteColors.map((color) => (
                    <button
                      type="button"
                      key={color}
                      onClick={() => setThemeColor(color)}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        themeColor === color ? "scale-125 ring-2 ring-white/50" : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsThemeModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-zinc-400 hover:text-foreground rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-accent-foreground bg-accent rounded-lg shadow-glow-sm"
                >
                  Create Theme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {isProjectModalOpen && activeThemeForProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-surface-100 border border-border rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-50">
              <h3 className="text-sm font-semibold text-foreground">
                Add Project to {activeThemeForProject.name}
              </h3>
              <button
                onClick={() => setIsProjectModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-foreground rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Project Name</label>
                <input
                  autoFocus
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Build Custom Memory Allocator, Chapter 5 Exercises"
                  required
                  className="w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsProjectModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-zinc-400 hover:text-foreground rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-accent-foreground bg-accent rounded-lg shadow-glow-sm"
                >
                  Add Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
