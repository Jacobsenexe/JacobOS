"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "@/context/ThemeContext";
import { TimerProvider } from "@/context/TimerContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { BreakAlertBanner } from "@/components/timer/BreakAlertBanner";
import { FinishSessionModal } from "@/components/timer/FinishSessionModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/login") return;

    fetch("/api/auth/setup-status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "enabled" && !data?.authenticated) {
          const from =
            window.location.pathname + window.location.search;
          const loginUrl =
            from && from !== "/"
              ? `/login?from=${encodeURIComponent(from)}`
              : "/login";
          window.location.href = loginUrl;
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname === "/login") {
    return <ThemeProvider>{children}</ThemeProvider>;
  }

  return (
    <ThemeProvider>
      <TimerProvider>
        <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground selection:bg-accent/30 selection:text-white">
          {/* Collapsible Left Sidebar */}
          <Sidebar />

          {/* Main Area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <Header onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />

            <main className="flex-1 overflow-y-auto p-6 md:p-8">
              {children}
            </main>
          </div>

          {/* Overlays & Modals */}
          <BreakAlertBanner />
          <FinishSessionModal />
          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
          />
        </div>
      </TimerProvider>
    </ThemeProvider>
  );
}
