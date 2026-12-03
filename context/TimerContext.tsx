"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";

export interface ActiveThemeMeta {
  id: string;
  name: string;
  color: string;
  icon?: string | null;
}

export interface ActiveProjectMeta {
  id: string;
  name: string;
}

interface TimerContextType {
  isRunning: boolean;
  isPaused: boolean;
  elapsedSeconds: number;
  selectedTheme: ActiveThemeMeta | null;
  selectedProject: ActiveProjectMeta | null;
  breakIntervalMins: number;
  breakReminderActive: boolean;
  dismissBreakReminder: () => void;
  startTimer: (theme: ActiveThemeMeta, project?: ActiveProjectMeta | null) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopAndReset: () => void;
  isFinishModalOpen: boolean;
  openFinishModal: () => void;
  closeFinishModal: () => void;
  sessionStartTime: Date | null;
  setBreakIntervalMins: (mins: number) => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedTheme, setSelectedTheme] = useState<ActiveThemeMeta | null>(null);
  const [selectedProject, setSelectedProject] = useState<ActiveProjectMeta | null>(null);
  const [breakIntervalMins, setBreakIntervalMins] = useState(45);
  const [breakReminderActive, setBreakReminderActive] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);

  const lastBreakAlertAtMin = useRef<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastServerUpdatedAtRef = useRef<number>(0);
  const isSyncingRef = useRef<boolean>(false);

  const syncTimerToServer = useCallback(async (payload: Record<string, unknown>) => {
    isSyncingRef.current = true;
    try {
      const res = await fetch("/api/timer/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.updatedAt === "number") {
          lastServerUpdatedAtRef.current = data.updatedAt;
        }
      }
    } catch {
      // Ignore network errors while keeping local timer running
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  const resetLocalState = useCallback(() => {
    setIsRunning(false);
    setIsPaused(false);
    setElapsedSeconds(0);
    setSelectedTheme(null);
    setSelectedProject(null);
    setSessionStartTime(null);
    setBreakReminderActive(false);
    setIsFinishModalOpen(false);
    localStorage.removeItem("jacobos-active-timer");
  }, []);

  // Restore timer from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("jacobos-active-timer");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.isRunning) {
          const paused = Boolean(parsed.isPaused);
          setSelectedTheme(parsed.selectedTheme);
          setSelectedProject(parsed.selectedProject);
          setSessionStartTime(new Date(parsed.sessionStartTime));
          setIsPaused(paused);
          setIsRunning(true);
          setBreakIntervalMins(parsed.breakIntervalMins || 45);

          let restoredSec = parsed.elapsedSeconds || 0;
          if (!paused) {
            const deltaSec = parsed.savedAt
              ? Math.max(0, Math.floor((Date.now() - parsed.savedAt) / 1000))
              : Math.max(0, Math.floor((Date.now() - new Date(parsed.sessionStartTime).getTime()) / 1000) - restoredSec);
            restoredSec = (parsed.elapsedSeconds || 0) + deltaSec;
          }
          setElapsedSeconds(restoredSec);

          syncTimerToServer({
            action: "start",
            theme: parsed.selectedTheme,
            project: parsed.selectedProject,
            sessionStartAt: parsed.sessionStartTime,
            elapsedSeconds: restoredSec,
            isPaused: paused,
          });
        }
      }
    } catch (e) {
      console.error("Error restoring timer state:", e);
    }
  }, [syncTimerToServer]);

  // Timer tick
  useEffect(() => {
    if (isRunning && !isPaused) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;

          // Check break interval
          const currentMins = Math.floor(next / 60);
          if (
            breakIntervalMins > 0 &&
            currentMins > 0 &&
            currentMins % breakIntervalMins === 0 &&
            lastBreakAlertAtMin.current !== currentMins
          ) {
            lastBreakAlertAtMin.current = currentMins;
            triggerBreakAlert(currentMins);
          }

          return next;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isPaused, breakIntervalMins]);

  // Sync to localStorage
  useEffect(() => {
    if (isRunning || isPaused) {
      localStorage.setItem(
        "jacobos-active-timer",
        JSON.stringify({
          isRunning,
          isPaused,
          elapsedSeconds,
          savedAt: Date.now(),
          selectedTheme,
          selectedProject,
          sessionStartTime: sessionStartTime?.toISOString(),
          breakIntervalMins,
        })
      );
    } else {
      localStorage.removeItem("jacobos-active-timer");
    }
  }, [isRunning, isPaused, elapsedSeconds, selectedTheme, selectedProject, sessionStartTime, breakIntervalMins]);

  // Poll server status so external controls (e.g. GNOME top-bar extension) sync back
  useEffect(() => {
    if (!isRunning || isFinishModalOpen) return;

    const pollId = setInterval(async () => {
      if (isSyncingRef.current) return;
      try {
        const res = await fetch("/api/timer/status", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (isSyncingRef.current) return;
        if (typeof data.updatedAt === "number" && data.updatedAt > lastServerUpdatedAtRef.current) {
          lastServerUpdatedAtRef.current = data.updatedAt;
          if (!data.isRunning) {
            resetLocalState();
          } else if (data.isPaused !== isPaused) {
            setIsPaused(data.isPaused);
            if (typeof data.elapsedSeconds === "number") {
              setElapsedSeconds(data.elapsedSeconds);
            }
          }
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 2500);

    return () => clearInterval(pollId);
  }, [isRunning, isPaused, isFinishModalOpen, resetLocalState]);

  const triggerBreakAlert = (mins: number) => {
    setBreakReminderActive(true);
    // Browser notification
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification("JacobOS Break Reminder", {
          body: `You've been focused for ${mins} minutes! Time to step back, stretch, and rest your eyes.`,
          icon: "/favicon.ico",
        });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }
  };

  const startTimer = (theme: ActiveThemeMeta, project?: ActiveProjectMeta | null) => {
    const start = new Date();
    setSelectedTheme(theme);
    setSelectedProject(project || null);
    setElapsedSeconds(0);
    lastBreakAlertAtMin.current = 0;
    setBreakReminderActive(false);
    setSessionStartTime(start);
    setIsRunning(true);
    setIsPaused(false);

    syncTimerToServer({
      action: "start",
      theme,
      project: project || null,
      sessionStartAt: start.toISOString(),
      elapsedSeconds: 0,
      isPaused: false,
    });

    // Request notification permission if not yet decided
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  };

  const pauseTimer = () => {
    setIsPaused(true);
    syncTimerToServer({ action: "pause", elapsedSeconds });
  };

  const resumeTimer = () => {
    setIsPaused(false);
    syncTimerToServer({ action: "resume", elapsedSeconds });
  };

  const stopAndReset = () => {
    resetLocalState();
    syncTimerToServer({ action: "stop" });
  };

  const openFinishModal = () => {
    setIsPaused(true);
    syncTimerToServer({ action: "pause", elapsedSeconds });
    setIsFinishModalOpen(true);
  };

  const closeFinishModal = () => {
    setIsFinishModalOpen(false);
  };

  const dismissBreakReminder = () => {
    setBreakReminderActive(false);
  };

  return (
    <TimerContext.Provider
      value={{
        isRunning,
        isPaused,
        elapsedSeconds,
        selectedTheme,
        selectedProject,
        breakIntervalMins,
        breakReminderActive,
        dismissBreakReminder,
        startTimer,
        pauseTimer,
        resumeTimer,
        stopAndReset,
        isFinishModalOpen,
        openFinishModal,
        closeFinishModal,
        sessionStartTime,
        setBreakIntervalMins,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used within TimerProvider");
  return ctx;
}
