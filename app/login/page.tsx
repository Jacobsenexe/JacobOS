"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
} from "lucide-react";
import { sanitizeRedirectPath } from "@/lib/auth";

function LoginForm() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authMode, setAuthMode] = useState<"loading" | "enabled" | "disabled" | "misconfigured">("loading");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated || data.mode === "disabled") {
          window.location.href = sanitizeRedirectPath(from);
          return;
        }
        setAuthMode(data.mode || "enabled");
      })
      .catch(() => {
        if (active) setAuthMode("enabled");
      });

    return () => {
      active = false;
    };
  }, [from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || submitting || authMode === "misconfigured") return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Anmeldung fehlgeschlagen");
        setSubmitting(false);
        return;
      }

      window.location.href = sanitizeRedirectPath(from);
    } catch {
      setError("Netzwerkfehler beim Anmelden");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex items-center justify-center p-4 selection:bg-accent/30 selection:text-white">
      <div className="w-full max-w-sm rounded-2xl bg-surface-100 border border-border p-6 md:p-7 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-200 border border-border flex items-center justify-center text-accent shadow-glow-sm">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h1 className="font-mono font-bold text-base tracking-wider text-foreground">
              JACOB<span className="text-accent">OS</span>
            </h1>
            <p className="text-[11px] text-zinc-500 font-mono uppercase tracking-tight">
              Life Operating System
            </p>
          </div>
        </div>

        {authMode === "misconfigured" ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>AUTH_PASSWORD fehlt</span>
            </div>
            <p className="leading-relaxed text-amber-200/80">
              Im Produktionsmodus ist JacobOS aus Sicherheitsgründen gesperrt, bis{" "}
              <code className="font-mono text-amber-100">AUTH_PASSWORD</code> in den
              Vercel Environment Variables (oder in <code className="font-mono text-amber-100">.env</code>) gesetzt ist.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="jacobos-password"
                className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-accent" />
                <span>Passwort</span>
              </label>
              <div className="relative">
                <input
                  id="jacobos-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoFocus
                  autoComplete="current-password"
                  disabled={authMode === "loading" || submitting}
                  className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2.5 pr-10 text-sm text-foreground placeholder:text-zinc-600 focus:outline-none focus:border-accent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!password || submitting || authMode === "loading"}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-sm transition-all"
            >
              <span>{submitting ? "Wird geprüft..." : "Anmelden"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-screen bg-background text-foreground flex items-center justify-center p-4">
          <div className="text-xs font-mono text-zinc-500">Lade JacobOS...</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
