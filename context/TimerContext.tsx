"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";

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
              : Math.max(
                  0,
                  Math.floor((Date.now() - new Date(parsed.sessionStartTime).getTime()) / 1000) - restoredSec
                );
            restoredSec = (parsed.elapsedSeconds || 0) + deltaSec;
          }
          setElapsedSeconds(restoredSec);
        }
      }
    } catch (e) {
      console.error("Error restoring timer state:", e);
    }
  }, []);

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
    setSelectedTheme(theme);
    setSelectedProject(project || null);
    setElapsedSeconds(0);
    lastBreakAlertAtMin.current = 0;
    setBreakReminderActive(false);
    setSessionStartTime(new Date());
    setIsRunning(true);
    setIsPaused(false);

    // Request notification permission if not yet decided
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  };

  const pauseTimer = () => {
    setIsPaused(true);
  };

  const resumeTimer = () => {
    setIsPaused(false);
  };

  const stopAndReset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setElapsedSeconds(0);
    setSelectedTheme(null);
    setSelectedProject(null);
    setSessionStartTime(null);
    setBreakReminderActive(false);
    setIsFinishModalOpen(false);
    localStorage.removeItem("jacobos-active-timer");
  };

  const openFinishModal = () => {
    setIsPaused(true);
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
