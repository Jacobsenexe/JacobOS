"use client";

import React, { useState } from "react";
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
