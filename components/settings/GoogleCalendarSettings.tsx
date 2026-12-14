"use client";

import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, AlertCircle, ExternalLink, LogOut, RefreshCw, ShieldCheck } from "lucide-react";

interface GoogleCalendarItem {
  id: string;
  name: string;
  color: string;
  primary: boolean;
  readOnly: boolean;
}

interface GoogleState {
  configured: boolean;
  connected: boolean;
  expired?: boolean;
  email: string | null;
  calendars: GoogleCalendarItem[];
  selected: string[];
  defaultCalendarId: string | null;
}

export function GoogleCalendarSettings() {
  const [state, setState] = useState<GoogleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [callbackUri, setCallbackUri] = useState("http://localhost:3000/api/google/callback");

  useEffect(() => {
    setCallbackUri(`${window.location.origin}/api/google/callback`);
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/google/calendars");
      setState(await res.json());
    } catch (e: any) {
      setBanner({ ok: false, text: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Show result of the OAuth redirect (?google=connected|error|missing-env)
    const params = new URLSearchParams(window.location.search);
    const status = params.get("google");
    if (status === "connected") setBanner({ ok: true, text: "Google Calendar erfolgreich verbunden." });
    if (status === "error") setBanner({ ok: false, text: `Verbindung fehlgeschlagen (${params.get("reason") || "unbekannt"}).` });
    if (status === "missing-env") setBanner({ ok: false, text: "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET fehlen in der .env-Datei." });
    if (status) window.history.replaceState(null, "", "/settings");
    load();
  }, []);

  const save = async (selected: string[], defaultCalendarId: string | null) => {
    if (!state) return;
    setState({ ...state, selected, defaultCalendarId });
    setSaving(true);
    try {
      await fetch("/api/google/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected, defaultCalendarId }),
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleCalendar = (id: string) => {
    if (!state) return;
    const selected = state.selected.includes(id)
      ? state.selected.filter((c) => c !== id)
      : [...state.selected, id];
    save(selected, state.defaultCalendarId);
  };

  const disconnect = async () => {
    if (!confirm("Google Calendar wirklich trennen?")) return;
    await fetch("/api/google/calendars", { method: "DELETE" });
    setBanner(null);
    load();
  };

  const writable = state?.calendars.filter((c) => !c.readOnly) || [];

  return (
    <div className="p-6 rounded-2xl bg-surface-100 border border-border space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-surface-200">
            <Calendar className="w-4 h-4 text-accent" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Google Calendar · Notion Calendar</h3>
            <p className="text-xs text-zinc-400">
              Zwei-Wege-Sync: Termine erscheinen sofort in deiner Notion Calendar App
            </p>
          </div>
        </div>

        {state?.connected ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Verbunden
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800 border border-border text-xs text-zinc-400">
            Nicht verbunden
          </span>
        )}
      </div>

      {banner && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            banner.ok
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}
        >
          {banner.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {loading ? (
        <div className="text-xs text-zinc-500 font-mono">Lade Google-Status...</div>
      ) : !state?.configured ? (
        /* .env missing -> setup instructions */
        <div className="p-4 rounded-xl bg-surface-50 border border-border space-y-2 text-xs text-zinc-400">
          <div className="font-semibold text-zinc-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-accent" /> Einmalige Einrichtung nötig
          </div>
          <ol className="list-decimal list-inside space-y-1 pl-1">
            <li>
              In der{" "}
              <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-accent underline inline-flex items-center gap-0.5">
                Google Cloud Console <ExternalLink className="w-3 h-3" />
              </a>{" "}
              ein Projekt anlegen und die <strong>Google Calendar API</strong> aktivieren.
            </li>
            <li>OAuth-Zustimmungsbildschirm (Extern) einrichten und dich als Testnutzer eintragen.</li>
            <li>
              OAuth-Client-ID (Webanwendung) erstellen, Redirect-URI:{" "}
              <code className="font-mono text-zinc-300">{callbackUri}</code>
            </li>
            <li>
              <code className="font-mono text-zinc-300">.env.example</code> nach <code className="font-mono text-zinc-300">.env</code> kopieren, Client-ID + Secret eintragen und den Server neu starten.
            </li>
          </ol>
          <p className="pt-1">Details stehen in der README.</p>
        </div>
      ) : !state.connected ? (
        <div className="space-y-3">
          {state.expired && (
            <div className="p-3 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Die Google-Anmeldung ist abgelaufen (im Testing-Modus nach 7 Tagen). Bitte neu verbinden.
            </div>
          )}
          <a
            href="/api/google/auth"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-xl shadow-glow-sm transition-all"
          >
            <Calendar className="w-4 h-4" />
            Mit Google verbinden
          </a>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-50 border border-border">
            <span className="text-xs text-zinc-300">
              Verbunden als <strong className="text-foreground">{state.email || "Google-Konto"}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button onClick={load} className="p-1.5 text-zinc-400 hover:text-foreground rounded-lg hover:bg-surface-200" title="Kalender neu laden">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={disconnect}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" /> Trennen
              </button>
            </div>
          </div>

          {/* Calendar selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">Angezeigte Kalender</label>
              {saving && <span className="text-[11px] text-zinc-500 font-mono">Speichern...</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {state.calendars.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-50 border border-border hover:border-zinc-700 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={state.selected.includes(c.id)}
                    onChange={() => toggleCalendar(c.id)}
                    className="accent-[var(--accent)]"
                  />
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="text-foreground truncate">{c.name}</span>
                  {c.primary && <span className="text-[10px] text-zinc-500 font-mono">primär</span>}
                  {c.readOnly && <span className="text-[10px] text-zinc-500 font-mono ml-auto">nur lesen</span>}
                </label>
              ))}
            </div>
          </div>

          {/* Default calendar */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-300">Standard-Kalender für neue Termine</label>
            <select
              value={state.defaultCalendarId || ""}
              onChange={(e) => save(state.selected, e.target.value)}
              className="w-full sm:w-80 px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent"
            >
              {writable.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
