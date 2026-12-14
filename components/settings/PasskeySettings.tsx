"use client";

import React, { useEffect, useState } from "react";
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";

interface PasskeyItem {
  id: string;
  name: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export function PasskeySettings() {
  const [authMode, setAuthMode] = useState<"loading" | "enabled" | "disabled" | "misconfigured">("loading");
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [deviceName, setDeviceName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const loadPasskeys = async () => {
    const res = await fetch("/api/auth/passkeys");
    if (res.ok) {
      const data = await res.json();
      setPasskeys(data.passkeys || []);
    }
  };

  useEffect(() => {
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data) => {
        setAuthMode(data.mode || "disabled");
        if (data.mode === "enabled" && data.authenticated) {
          loadPasskeys().catch(() => {});
        }
      })
      .catch(() => setAuthMode("disabled"));
  }, []);

  const handleAddPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adding) return;
    if (!browserSupportsWebAuthn()) {
      setBanner({
        ok: false,
        text: "Dieser Browser unterstützt keine Passkeys (WebAuthn).",
      });
      return;
    }

    setBanner(null);
    setAdding(true);
    try {
      const optRes = await fetch("/api/auth/passkey/register/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const options = await optRes.json().catch(() => ({}));
      if (!optRes.ok) {
        throw new Error(options.error || "Optionen konnten nicht geladen werden.");
      }

      const attestation = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: attestation,
          name: deviceName.trim() || "Neues Gerät",
        }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Passkey konnte nicht registriert werden.");
      }

      setDeviceName("");
      await loadPasskeys();
      setBanner({ ok: true, text: "Neuer Passkey erfolgreich hinzugefügt." });
    } catch (err: any) {
      const msg =
        err?.name === "NotAllowedError"
          ? "Passkey-Registrierung wurde abgebrochen."
          : err?.name === "InvalidStateError"
          ? "Dieses Gerät ist bereits mit einem Passkey registriert."
          : err?.message || "Fehler beim Hinzufügen des Passkeys.";
      setBanner({ ok: false, text: msg });
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId || passkeys.length <= 1) return;
    setBanner(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/auth/passkeys/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Löschen fehlgeschlagen.");
      }
      await loadPasskeys();
      setBanner({ ok: true, text: "Passkey entfernt." });
    } catch (err: any) {
      setBanner({ ok: false, text: err?.message || "Löschen fehlgeschlagen." });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Fingerprint className="w-4 h-4 text-accent" />
          <span>Sicherheit & Passkeys</span>
        </h3>
        {authMode === "enabled" && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Passkey-Schutz aktiv
          </span>
        )}
      </div>

      {authMode === "loading" ? (
        <div className="text-xs text-zinc-500 font-mono">Lade Sicherheitsstatus...</div>
      ) : authMode === "disabled" ? (
        <div className="p-4 rounded-xl bg-surface-50 border border-border text-xs text-zinc-400">
          Im lokalen Entwicklungsmodus ohne <code className="font-mono text-zinc-200">AUTH_SECRET</code>{" "}
          ist die Passkey-Anmeldung deaktiviert. Auf Vercel (mit gesetztem{" "}
          <code className="font-mono text-zinc-200">AUTH_SECRET</code>) ist JacobOS automatisch
          ausschließlich per Passkey geschützt.
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-zinc-400 leading-relaxed">
            Empfehlung: Registriere mindestens <strong>2 Passkeys</strong> (z. B. deinen Laptop
            und Windows Hello am PC oder dein Smartphone), damit du dich auch bei Geräteverlust
            jederzeit anmelden kannst.
          </p>

          {banner && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                banner.ok
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-red-500/10 border-red-500/30 text-red-400"
              }`}
            >
              {banner.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
          )}

          {/* Registered Passkeys */}
          <div className="space-y-2">
            {passkeys.map((pk) => {
              const isLast = passkeys.length <= 1;
              return (
                <div
                  key={pk.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-50 border border-border"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface-100 border border-border flex items-center justify-center text-accent shrink-0">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {pk.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-surface-200 text-zinc-300 border border-border">
                          {pk.backedUp ? "Synchronisiert" : "Gerätegebunden"}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        Erstellt: {new Date(pk.createdAt).toLocaleDateString("de-DE")}
                        {pk.lastUsedAt
                          ? ` · Zuletzt genutzt: ${new Date(pk.lastUsedAt).toLocaleDateString("de-DE")}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(pk.id)}
                    disabled={isLast || deletingId === pk.id}
                    title={
                      isLast
                        ? "Der letzte Passkey kann nicht gelöscht werden. Füge zuerst einen zweiten Passkey hinzu."
                        : "Passkey entfernen"
                    }
                    className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-35 disabled:hover:text-zinc-500 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add another Passkey */}
          <form onSubmit={handleAddPasskey} className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Gerätename (z. B. PC Windows Hello)"
              maxLength={60}
              disabled={adding}
              className="flex-1 rounded-xl bg-surface-50 border border-border px-3.5 py-2 text-xs text-foreground placeholder:text-zinc-500 focus:outline-none focus:border-accent transition-colors"
            />
            <button
              type="submit"
              disabled={adding}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 disabled:opacity-50 rounded-xl shadow-glow-sm transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{adding ? "Warte auf Gerät..." : "Weiteren Passkey hinzufügen"}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
