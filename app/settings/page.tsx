"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useTimer } from "@/context/TimerContext";
import { GoogleCalendarSettings } from "@/components/settings/GoogleCalendarSettings";
import { PasskeySettings } from "@/components/settings/PasskeySettings";
import {
  Settings as SettingsIcon,
  Palette,
  Coffee,
  CheckCircle2,
  Bell,
} from "lucide-react";

export default function SettingsPage() {
  const { currentTheme, setThemeId, themes } = useTheme();
  const { breakIntervalMins, setBreakIntervalMins } = useTimer();

  const [notificationPermission, setNotificationPermission] = useState<string>("default");

  useEffect(() => {
    // Check notification status
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationPermission(Notification.permission);
    }

  }, []);

  const requestNotification = () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      Notification.requestPermission().then((perm) => {
        setNotificationPermission(perm);
      });
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-16">
      {/* Page Title */}
      <div className="pb-2 border-b border-border">
        <h2 className="text-lg font-semibold text-foreground tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-accent" />
          <span>System Settings</span>
        </h2>
        <p className="text-xs text-zinc-400">
          Personalize themes, break notifications, and connect Google Calendar (Notion Calendar)
        </p>
      </div>

      {/* SECTION 1: THEME & AESTHETICS */}
      <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Palette className="w-4 h-4 text-accent" />
            <span>Tech Aesthetic Theme</span>
          </h3>
          <span className="text-xs text-zinc-400 font-mono">Current: {currentTheme.name}</span>
        </div>
        <p className="text-xs text-zinc-400">
          Switch between curated dark developer aesthetics. Changes apply globally in real-time.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
          {themes.map((t) => {
            const isSelected = currentTheme.id === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setThemeId(t.id)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "bg-surface-50 border-accent shadow-glow-sm"
                    : "bg-surface-50/50 border-border hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: t.previewColor }}
                    />
                    <span className="text-xs font-semibold text-foreground">{t.name}</span>
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-accent" />}
                </div>
                <p className="text-[11px] text-zinc-400 mt-2 line-clamp-2">{t.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: BREAK & FOCUS SETTINGS */}
      <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Coffee className="w-4 h-4 text-accent" />
            <span>Focus & Break Reminders</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Interval */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300">Default Break Interval</label>
            <p className="text-xs text-zinc-500">
              When focusing in Reverse Timeblocking, JacobOS will alert you to step back every:
            </p>
            <div className="flex items-center gap-2 pt-1">
              {[25, 45, 50, 60, 90].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setBreakIntervalMins(mins)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-all ${
                    breakIntervalMins === mins
                      ? "bg-accent/10 border-accent text-accent font-bold"
                      : "bg-surface-50 border-border text-zinc-400 hover:text-foreground"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Browser Notifications */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-zinc-400" />
              <span>Browser Desktop Notifications</span>
            </label>
            <p className="text-xs text-zinc-500">
              Receive alert notifications even when JacobOS is in a background tab.
            </p>
            <div className="pt-1">
              {notificationPermission === "granted" ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Notifications enabled
                </span>
              ) : (
                <button
                  onClick={requestNotification}
                  className="px-3.5 py-1.5 text-xs font-medium text-accent-foreground bg-accent hover:opacity-90 rounded-lg transition-opacity"
                >
                  Enable Notifications
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: GOOGLE CALENDAR (NOTION CALENDAR) */}
      <GoogleCalendarSettings />

      {/* SECTION 4: SECURITY & PASSKEYS */}
      <PasskeySettings />
    </div>
  );
}
