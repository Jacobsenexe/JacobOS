"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { THEMES, ThemeDefinition } from "@/lib/theme-config";

interface ThemeContextType {
  currentTheme: ThemeDefinition;
  setThemeId: (id: string) => void;
  themes: ThemeDefinition[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<ThemeDefinition>(THEMES[0]);

  useEffect(() => {
    // 1. Check local storage
    const savedThemeId = localStorage.getItem("jacobos-theme");
    if (savedThemeId) {
      const found = THEMES.find((t) => t.id === savedThemeId);
      if (found) {
        applyTheme(found);
        setCurrentTheme(found);
        return;
      }
    }

    // 2. Fallback to API preferences
    fetch("/api/settings")
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (data?.preference?.activeThemeId) {
          const found = THEMES.find((t) => t.id === data.preference.activeThemeId);
          if (found) {
            applyTheme(found);
            setCurrentTheme(found);
          }
        }
      })
      .catch(() => {});
  }, []);

  const applyTheme = (theme: ThemeDefinition) => {
    const root = document.documentElement;
    Object.entries(theme.variables).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    // Toggle dark class
    root.classList.add("dark");
  };

  const setThemeId = (id: string) => {
    const found = THEMES.find((t) => t.id === id);
    if (found) {
      applyTheme(found);
      setCurrentTheme(found);
      localStorage.setItem("jacobos-theme", id);

      // Persist to server
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-preferences", activeThemeId: id }),
      }).catch(() => {});
    }
  };

  return (
    <ThemeContext.Provider value={{ currentTheme, setThemeId, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
