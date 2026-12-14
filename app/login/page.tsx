"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Laptop,
  Mail,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { sanitizeRedirectPath } from "@/lib/auth-config";

interface SetupStatus {
  mode: "enabled" | "disabled" | "misconfigured";
  authenticated: boolean;
  hasUsers: boolean | null;
  hasPasskeys: boolean | null;
  dbError?: boolean;
  setupConfigured: boolean;
  user?: { name: string; email: string } | null;
}

function generateBootstrapSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function LoginForm() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");

  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [ownerName, setOwnerName] = useState("Jacob");
  const [email, setEmail] = useState("");
  const [deviceName, setDeviceName] = useState("Mein Gerät");
  const [setupToken, setSetupToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/setup-status", { cache: "no-store" });
      const data: SetupStatus = await res.json();
      if (data.mode === "disabled" || (data.authenticated && data.hasPasskeys)) {
        window.location.href = sanitizeRedirectPath(from);
        return;
      }
      setStatus(data);
    } catch {
      setStatus({
        mode: "enabled",
        authenticated: false,
        hasUsers: null,
        hasPasskeys: null,
        dbError: true,
        setupConfigured: false,
      });
    }
  }, [from]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handlePasskeyLogin = async () => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await authClient.signIn.passkey();
      if (res?.error) {
        setError(res.error.message || "Passkey-Anmeldung fehlgeschlagen.");
        setSubmitting(false);
        return;
      }
      window.location.href = sanitizeRedirectPath(from);
    } catch (err: any) {
      setError(err?.message || "Passkey-Anmeldung fehlgeschlagen.");
      setSubmitting(false);
    }
  };

  const handleBootstrapSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !email.trim() || !setupToken.trim()) return;
    setError(null);
    setSubmitting(true);

    try {
      const randomPassword = generateBootstrapSecret();
      const signUpRes = await authClient.signUp.email(
        {
          name: ownerName.trim() || "Jacob",
          email: email.trim(),
          password: randomPassword,
        },
        {
          headers: {
            "x-setup-token": setupToken.trim(),
          },
        }
      );

      if (signUpRes?.error) {
        setError(
          signUpRes.error.message || "Account-Erstellung fehlgeschlagen."
        );
        setSubmitting(false);
        return;
      }

      const passkeyRes = await authClient.passkey.addPasskey({
        name: deviceName.trim() || "Mein Gerät",
      });

      if (passkeyRes?.error) {
        setError(
          passkeyRes.error.message ||
            "Account wurde angelegt, aber Passkey-Verknüpfung wurde abgebrochen. Bitte jetzt verknüpfen."
        );
        setSubmitting(false);
        await loadStatus();
        return;
      }

      window.location.href = sanitizeRedirectPath(from);
    } catch (err: any) {
      setError(err?.message || "Ersteinrichtung fehlgeschlagen.");
      setSubmitting(false);
      await loadStatus();
    }
  };

  const handleLinkFirstPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await authClient.passkey.addPasskey({
        name: deviceName.trim() || "Mein Gerät",
      });

      if (res?.error) {
        setError(res.error.message || "Passkey-Verknüpfung fehlgeschlagen.");
        setSubmitting(false);
        return;
      }

      window.location.href = sanitizeRedirectPath(from);
    } catch (err: any) {
      setError(err?.message || "Passkey-Verknüpfung fehlgeschlagen.");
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
              Better Auth · Passkey Security
            </p>
          </div>
        </div>

        {!status ? (
          <div className="py-4 text-xs font-mono text-zinc-500">
            Prüfe Sicherheitsstatus...
          </div>
        ) : status.mode === "misconfigured" ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>BETTER_AUTH_SECRET fehlt</span>
            </div>
            <p className="leading-relaxed text-amber-200/80">
              Im Produktionsmodus ist JacobOS aus Sicherheitsgründen gesperrt, bis{" "}
              <code className="font-mono text-amber-100">BETTER_AUTH_SECRET</code> (und
              für die Ersteinrichtung{" "}
              <code className="font-mono text-amber-100">AUTH_SETUP_TOKEN</code>) in den
              Vercel Environment Variables gesetzt sind.
            </p>
          </div>
        ) : status.dbError ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-red-200">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Datenbank nicht erreichbar</span>
            </div>
            <p className="leading-relaxed text-red-200/80">
              Die Verbindung zu PostgreSQL (<code className="font-mono">DATABASE_URL</code>) ist
              aktuell fehlgeschlagen. Bitte Datenbank-Konfiguration und Schema-Push prüfen.
            </p>
          </div>
        ) : status.authenticated && !status.hasPasskeys ? (
          /* Resume interrupted Passkey linking */
          <form onSubmit={handleLinkFirstPasskey} className="space-y-4">
            <div className="p-3 rounded-xl bg-surface-50 border border-border text-xs text-zinc-400 leading-relaxed">
              Account erstellt ({status.user?.email}). Bitte verknüpfe jetzt noch deinen{" "}
              <span className="text-foreground font-medium">ersten Passkey</span>, um den
              Zugang abzuschließen.
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="jacobos-resume-device"
                className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
              >
                <Laptop className="w-3.5 h-3.5 text-accent" />
                <span>Gerätename</span>
              </label>
              <input
                id="jacobos-resume-device"
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="z. B. Mein Laptop"
                maxLength={60}
                disabled={submitting}
                className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2 text-sm text-foreground placeholder:text-zinc-600 focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50 shadow-glow-sm transition-all"
            >
              <Fingerprint className="w-4 h-4" />
              <span>
                {submitting ? "Warte auf Gerät..." : "Ersten Passkey jetzt verknüpfen"}
              </span>
            </button>
          </form>
        ) : !status.hasUsers ? (
          /* Initial Single-User Bootstrap */
          !status.setupConfigured ? (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>AUTH_SETUP_TOKEN fehlt</span>
              </div>
              <p className="leading-relaxed text-amber-200/80">
                Es existiert noch kein Besitzer-Account. Setze einmalig{" "}
                <code className="font-mono text-amber-100">AUTH_SETUP_TOKEN</code> in
                Vercel oder deiner <code className="font-mono text-amber-100">.env</code>,
                um JacobOS einzurichten.
              </p>
            </div>
          ) : (
            <form onSubmit={handleBootstrapSetup} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-surface-50 border border-border text-xs text-zinc-400 leading-relaxed">
                Ersteinrichtung: Lege deinen einmaligen Besitzer-Account an und verknüpfe
                direkt deinen ersten <span className="text-foreground font-medium">Passkey</span>.
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="jacobos-name"
                  className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-accent" />
                  <span>Name</span>
                </label>
                <input
                  id="jacobos-name"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                  disabled={submitting}
                  className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2 text-sm text-foreground focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="jacobos-email"
                  className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-accent" />
                  <span>E-Mail</span>
                </label>
                <input
                  id="jacobos-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jacob@example.com"
                  required
                  autoFocus
                  disabled={submitting}
                  className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2 text-sm text-foreground placeholder:text-zinc-600 focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="jacobos-device-name"
                  className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                >
                  <Laptop className="w-3.5 h-3.5 text-accent" />
                  <span>Gerätename (Passkey)</span>
                </label>
                <input
                  id="jacobos-device-name"
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="z. B. Mein Laptop"
                  maxLength={60}
                  disabled={submitting}
                  className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2 text-sm text-foreground placeholder:text-zinc-600 focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="jacobos-setup-token"
                  className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-accent" />
                  <span>Setup-Token</span>
                </label>
                <div className="relative">
                  <input
                    id="jacobos-setup-token"
                    type={showToken ? "text" : "password"}
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    placeholder="AUTH_SETUP_TOKEN"
                    required
                    disabled={submitting}
                    className="w-full rounded-xl bg-surface-50 border border-border px-3.5 py-2 pr-10 text-sm text-foreground placeholder:text-zinc-600 focus:outline-none focus:border-accent transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-foreground transition-colors"
                    aria-label={showToken ? "Token verbergen" : "Token anzeigen"}
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                disabled={!email.trim() || !setupToken.trim() || submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-sm transition-all"
              >
                <Fingerprint className="w-4 h-4" />
                <span>
                  {submitting
                    ? "Richte Account & Passkey ein..."
                    : "Account & ersten Passkey einrichten"}
                </span>
              </button>
            </form>
          )
        ) : !status.hasPasskeys ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Passkey fehlt noch</span>
            </div>
            <p className="leading-relaxed text-amber-200/80">
              Es wurde bereits ein Account angelegt, aber noch kein Passkey verknüpft.
              Falls du den Vorgang abgebrochen hast und keine aktive Session mehr hast,
              lösche die Zeile in der Tabelle <code className="font-mono">user</code> in
              deiner Postgres-Datenbank, um die Einrichtung neu zu starten.
            </p>
          </div>
        ) : (
          /* Standard Passkey Login */
          <div className="space-y-4">
            <p className="text-xs text-zinc-400 leading-relaxed">
              Melde dich kryptografisch sicher über Better Auth mit deinem hinterlegten
              Passkey an (Fingerabdruck, Windows Hello, Face ID oder Sicherheitsschlüssel).
            </p>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handlePasskeyLogin}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-sm transition-all"
            >
              <Fingerprint className="w-4 h-4" />
              <span>{submitting ? "Warte auf Passkey..." : "Mit Passkey anmelden"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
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
