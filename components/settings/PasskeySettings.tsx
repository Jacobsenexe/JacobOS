"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  LogOut,
  Monitor,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface PasskeyItem {
  id: string;
  name?: string | null;
  deviceType: string;
  backedUp: boolean;
  createdAt?: string | Date | null;
}

interface SessionItem {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: string | Date;
  expiresAt: string | Date;
}

export function PasskeySettings() {
  const [authMode, setAuthMode] = useState<
    "loading" | "enabled" | "disabled" | "misconfigured"
  >("loading");
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [deviceName, setDeviceName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const loadSecurityData = useCallback(async () => {
    const [pkRes, sessRes] = await Promise.all([
      authClient.passkey.listUserPasskeys(),
      authClient.listSessions(),
    ]);
    if (pkRes?.data) {
      setPasskeys(pkRes.data);
    }
    if (sessRes?.data) {
      setSessions(sessRes.data);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/setup-status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setAuthMode(data.mode || "disabled");
        if (data.mode === "enabled" && data.authenticated) {
          loadSecurityData().catch(() => {});
        }
      })
      .catch(() => setAuthMode("disabled"));
  }, [loadSecurityData]);

  const handleAddPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adding) return;

    setBanner(null);
    setAdding(true);
    try {
      const res = await authClient.passkey.addPasskey({
        name: deviceName.trim() || "Neues Gerät",
      });

      if (res?.error) {
        setBanner({
          ok: false,
          text: res.error.message || "Passkey konnte nicht registriert werden.",
        });
        return;
      }

      setDeviceName("");
      await loadSecurityData();
      setBanner({ ok: true, text: "Neuer Passkey erfolgreich hinzugefügt." });
    } catch (err: any) {
      setBanner({
        ok: false,
        text: err?.message || "Fehler beim Hinzufügen des Passkeys.",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId || passkeys.length <= 1) return;
    setBanner(null);
    setDeletingId(id);
    try {
      const res = await authClient.passkey.deletePasskey({ id });
      if (res?.error) {
        setBanner({
          ok: false,
          text: res.error.message || "Löschen fehlgeschlagen.",
        });
        return;
      }
      await loadSecurityData();
      setBanner({ ok: true, text: "Passkey entfernt." });
    } catch (err: any) {
      setBanner({ ok: false, text: err?.message || "Löschen fehlgeschlagen." });
    } finally {
      setDeletingId(null);
    }
  };

  const handleRevokeOthers = async () => {
    if (revokingOthers) return;
    setBanner(null);
    setRevokingOthers(true);
    try {
      const res = await authClient.revokeOtherSessions();
      if (res?.error) {
        setBanner({
          ok: false,
          text: res.error.message || "Sitzungen konnten nicht beendet werden.",
        });
        return;
      }
      await loadSecurityData();
      setBanner({ ok: true, text: "Alle anderen Sitzungen wurden abgemeldet." });
    } catch (err: any) {
      setBanner({
        ok: false,
        text: err?.message || "Sitzungen konnten nicht beendet werden.",
      });
    } finally {
      setRevokingOthers(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Fingerprint className="w-4 h-4 text-accent" />
          <span>Sicherheit & Passkeys (Better Auth)</span>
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
          Im lokalen Entwicklungsmodus ohne{" "}
          <code className="font-mono text-zinc-200">BETTER_AUTH_SECRET</code> ist die
          Passkey-Anmeldung deaktiviert. Auf Vercel (mit gesetztem{" "}
          <code className="font-mono text-zinc-200">BETTER_AUTH_SECRET</code>) ist JacobOS
          automatisch ausschließlich per Passkey geschützt.
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-zinc-400 leading-relaxed">
            Empfehlung: Registriere mindestens <strong>2 Passkeys</strong> (z. B. deinen
            Laptop und Windows Hello am PC oder dein Smartphone), damit du dich auch bei
            Geräteverlust jederzeit anmelden kannst.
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
                          {pk.name || "Passkey"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-surface-200 text-zinc-300 border border-border">
                          {pk.backedUp ? "Synchronisiert" : "Gerätegebunden"}
                        </span>
                      </div>
                      {pk.createdAt && (
                        <div className="text-[11px] text-zinc-500 mt-0.5">
                          Erstellt: {new Date(pk.createdAt).toLocaleDateString("de-DE")}
                        </div>
                      )}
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
          <form onSubmit={handleAddPasskey} className="flex flex-col sm:flex-row gap-2">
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

          {/* Active Sessions */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-accent" />
                <span>Aktive Sitzungen ({sessions.length})</span>
              </div>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={handleRevokeOthers}
                  disabled={revokingOthers}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>
                    {revokingOthers
                      ? "Wird abgemeldet..."
                      : "Alle anderen Geräte abmelden"}
                  </span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface-50 border border-border text-[11px] text-zinc-400"
                >
                  <span className="truncate font-mono">
                    {s.userAgent || "Browser-Sitzung"}
                  </span>
                  <span className="shrink-0 text-zinc-500">
                    bis {new Date(s.expiresAt).toLocaleDateString("de-DE")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
