"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Laptop,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { sanitizeRedirectPath } from "@/lib/auth";

interface AuthStatus {
  mode: "enabled" | "disabled" | "misconfigured";
  authenticated: boolean;
  hasPasskeys: boolean | null;
  dbError?: boolean;
  setupConfigured: boolean;
}

function formatWebAuthnError(err: unknown): string {
  const name = (err as { name?: string })?.name;
  if (name === "NotAllowedError") {
    return "Der Passkey-Vorgang wurde abgebrochen oder ist abgelaufen.";
  }
  if (name === "InvalidStateError") {
    return "Für dieses Gerät ist bereits ein Passkey registriert.";
  }
  if (name === "NotSupportedError") {
    return "Dieser Browser oder dieses Gerät unterstützt keine Passkeys (WebAuthn).";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Passkey-Authentifizierung fehlgeschlagen.";
}

function LoginForm() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");

  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [webAuthnSupported, setWebAuthnSupported] = useState(true);
  const [deviceName, setDeviceName] = useState("Mein Gerät");
  const [setupToken, setSetupToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setWebAuthnSupported(browserSupportsWebAuthn());

    let active = true;
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data: AuthStatus) => {
        if (!active) return;
        if (data.authenticated || data.mode === "disabled") {
          window.location.href = sanitizeRedirectPath(from);
          return;
        }
        setStatus(data);
      })
      .catch(() => {
        if (active) {
          setStatus({
            mode: "enabled",
            authenticated: false,
            hasPasskeys: null,
            dbError: true,
            setupConfigured: false,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [from]);

  const handlePasskeyLogin = async () => {
    if (submitting || !webAuthnSupported) return;
    setError(null);
    setSubmitting(true);

    try {
      const optRes = await fetch("/api/auth/passkey/login/options", {
        method: "POST",
      });
      const options = await optRes.json().catch(() => ({}));
      if (!optRes.ok) {
        throw new Error(options.error || "Anmelde-Optionen konnten nicht geladen werden.");
      }

      const assertion = await startAuthentication({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: assertion }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Passkey-Anmeldung fehlgeschlagen.");
      }

      window.location.href = sanitizeRedirectPath(from);
    } catch (err) {
      setError(formatWebAuthnError(err));
      setSubmitting(false);
    }
  };

  const handleBootstrapRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !webAuthnSupported || !setupToken.trim()) return;
    setError(null);
    setSubmitting(true);

    try {
      const optRes = await fetch("/api/auth/passkey/register/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setupToken: setupToken.trim() }),
      });
      const options = await optRes.json().catch(() => ({}));
      if (!optRes.ok) {
        throw new Error(options.error || "Registrierung konnte nicht gestartet werden.");
      }

      const attestation = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: attestation,
          name: deviceName.trim() || "Mein Gerät",
          setupToken: setupToken.trim(),
        }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Passkey-Registrierung fehlgeschlagen.");
      }

      window.location.href = sanitizeRedirectPath(from);
    } catch (err) {
      setError(formatWebAuthnError(err));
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
              Passkey-gesichertes Life OS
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
              <span>AUTH_SECRET fehlt</span>
            </div>
            <p className="leading-relaxed text-amber-200/80">
              Im Produktionsmodus ist JacobOS aus Sicherheitsgründen gesperrt, bis{" "}
              <code className="font-mono text-amber-100">AUTH_SECRET</code> (und für die
              Ersteinrichtung <code className="font-mono text-amber-100">AUTH_SETUP_TOKEN</code>)
              in den Vercel Environment Variables gesetzt sind.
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
        ) : !webAuthnSupported ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs space-y-1.5">
            <div className="font-semibold text-red-200">WebAuthn nicht unterstützt</div>
            <p className="text-red-200/80">
              Bitte öffne JacobOS in einem aktuellen Browser (Chrome, Edge, Firefox oder Safari)
              über HTTPS oder <code className="font-mono">localhost</code>.
            </p>
          </div>
        ) : status.hasPasskeys === false ? (
          /* First-time Passkey Bootstrap */
          !status.setupConfigured ? (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>AUTH_SETUP_TOKEN fehlt</span>
              </div>
              <p className="leading-relaxed text-amber-200/80">
                Es ist noch kein Passkey registriert. Setze einmalig{" "}
                <code className="font-mono text-amber-100">AUTH_SETUP_TOKEN</code> in Vercel oder
                deiner <code className="font-mono text-amber-100">.env</code>, um deinen ersten
                Passkey sicher zu verknüpfen.
              </p>
            </div>
          ) : (
            <form onSubmit={handleBootstrapRegister} className="space-y-4">
              <div className="p-3 rounded-xl bg-surface-50 border border-border text-xs text-zinc-400 leading-relaxed">
                Ersteinrichtung: Verknüpfe deinen ersten{" "}
                <span className="text-foreground font-medium">Passkey</span> (z. B. Fingerabdruck,
                Windows Hello oder Hardware-Key) mit dem einmaligen Setup-Token.
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="jacobos-device-name"
                  className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                >
                  <Laptop className="w-3.5 h-3.5 text-accent" />
                  <span>Gerätename</span>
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

              <div className="space-y-1.5">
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
                    autoFocus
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
                disabled={!setupToken.trim() || submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-sm transition-all"
              >
                <Fingerprint className="w-4 h-4" />
                <span>{submitting ? "Registriere Passkey..." : "Ersten Passkey registrieren"}</span>
              </button>
            </form>
          )
        ) : (
          /* Standard Passkey Login */
          <div className="space-y-4">
            <p className="text-xs text-zinc-400 leading-relaxed">
              Melde dich kryptografisch sicher mit deinem hinterlegten Passkey an (z. B.
              Fingerabdruck, Windows Hello, Face ID oder Sicherheitsschlüssel).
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
