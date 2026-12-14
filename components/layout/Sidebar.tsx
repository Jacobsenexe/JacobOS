"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTimer } from "@/context/TimerContext";
import { formatSecondsToDigital } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import {
  LayoutDashboard,
  Timer,
  Calendar,
  Layers,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Play,
  Pause,
  LogOut,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const { isRunning, isPaused, elapsedSeconds, selectedTheme, pauseTimer, resumeTimer } = useTimer();

  useEffect(() => {
    fetch("/api/auth/setup-status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "enabled" && data?.authenticated) {
          setAuthEnabled(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await authClient.signOut().catch(() => {});
    window.location.href = "/login";
  };

  const navItems = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Focus Timer", href: "/timer", icon: Timer },
    { label: "Calendar", href: "/calendar", icon: Calendar },
    { label: "Themes & Projects", href: "/themes", icon: Layers },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <aside
      className={`relative flex flex-col border-r border-border bg-surface-50 transition-all duration-300 z-30 ${
        isCollapsed ? "w-18" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-border">
        {!isCollapsed && (
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-surface-200 border border-border flex items-center justify-center text-accent group-hover:border-accent transition-colors">
              <Sparkles className="w-4 h-4 text-accent" />
            </div>
            <div>
              <span className="font-mono font-bold text-sm tracking-wider text-foreground">
                JACOB<span className="text-accent">OS</span>
              </span>
              <span className="block text-[10px] text-zinc-500 font-mono tracking-tight uppercase">
                Life Operating System
              </span>
            </div>
          </Link>
        )}

        {isCollapsed && (
          <Link href="/" className="mx-auto">
            <div className="w-9 h-9 rounded-lg bg-surface-200 border border-border flex items-center justify-center text-accent">
              <Sparkles className="w-4 h-4 text-accent" />
            </div>
          </Link>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`p-1.5 rounded-lg text-zinc-400 hover:text-foreground hover:bg-surface-200 transition-colors ${
            isCollapsed ? "hidden" : ""
          }`}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? "bg-accent/10 text-accent border border-accent/20 shadow-glow-sm"
                  : "text-zinc-400 hover:text-foreground hover:bg-surface-100"
              } ${isCollapsed ? "justify-center px-0" : ""}`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-accent" : ""}`} />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Active Timer Dock in Sidebar */}
      {isRunning && (
        <div className="p-3 border-t border-border bg-surface-100/50">
          {!isCollapsed ? (
            <div className="p-3 rounded-xl bg-surface-100 border border-border">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full animate-ping"
                    style={{ backgroundColor: selectedTheme?.color || "#6366f1" }}
                  />
                  <span className="text-[11px] font-medium text-foreground truncate max-w-[110px]">
                    {selectedTheme?.name || "Focusing"}
                  </span>
                </div>
                <button
                  onClick={isPaused ? resumeTimer : pauseTimer}
                  className="p-1 rounded text-zinc-400 hover:text-foreground hover:bg-surface-200"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-lg font-mono font-bold text-accent">
                {formatSecondsToDigital(elapsedSeconds)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 py-1">
              <span
                className="w-2.5 h-2.5 rounded-full animate-pulse"
                style={{ backgroundColor: selectedTheme?.color || "#6366f1" }}
              />
              <span className="text-[10px] font-mono text-accent">
                {Math.floor(elapsedSeconds / 60)}m
              </span>
            </div>
          )}
        </div>
      )}

      {/* Footer: Logout & Collapse Toggle */}
      {(authEnabled || isCollapsed) && (
        <div className="p-3 border-t border-border flex flex-col gap-1.5">
          {authEnabled && (
            <button
              onClick={handleLogout}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors ${
                isCollapsed ? "justify-center px-0" : ""
              }`}
              title="Abmelden"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Abmelden</span>}
            </button>
          )}
          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(false)}
              className="mx-auto p-1.5 rounded-lg text-zinc-400 hover:text-foreground hover:bg-surface-200 transition-colors"
              title="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
