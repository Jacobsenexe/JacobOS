"use client";

import React, { useState, useEffect } from "react";
import { X, Calendar as CalendarIcon, Trash2, CheckCircle2, ExternalLink, Lock } from "lucide-react";
import { addHours, format } from "date-fns";
import { GOOGLE_EVENT_COLORS } from "@/lib/google-colors";

export interface CalendarEventItem {
  id: string;
  source: "google" | "local";
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  allDay: boolean;
  color: string;
  colorId: string | null;
  calendarId: string | null;
  calendarName: string | null;
  readOnly: boolean;
  htmlLink?: string | null;
}

export interface WritableCalendar {
  id: string;
  name: string;
  color: string;
}

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  eventToEdit?: CalendarEventItem | null;
  defaultDate?: Date;
  defaultAllDay?: boolean;
  isGoogle: boolean;
  calendars: WritableCalendar[];
  defaultCalendarId: string | null;
}

const LOCAL_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#f43f5e", "#06b6d4"];

export function EventModal({
  isOpen,
  onClose,
  onSave,
  eventToEdit,
  defaultDate,
  defaultAllDay,
  isGoogle,
  calendars,
  defaultCalendarId,
}: EventModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [start, setStart] = useState(""); // "yyyy-MM-ddTHH:mm" or "yyyy-MM-dd"
  const [end, setEnd] = useState("");
  const [calendarId, setCalendarId] = useState<string>("");
  const [colorId, setColorId] = useState<string | null>(null); // Google
  const [color, setColor] = useState(LOCAL_COLORS[0]); // local mode
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (eventToEdit) {
      const s = new Date(eventToEdit.startDate);
      const e = new Date(eventToEdit.endDate);
      setTitle(eventToEdit.title);
      setDescription(eventToEdit.description || "");
      setAllDay(eventToEdit.allDay);
      setStart(format(s, eventToEdit.allDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm"));
      setEnd(format(e, eventToEdit.allDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm"));
      setCalendarId(eventToEdit.calendarId || defaultCalendarId || "");
      setColorId(eventToEdit.colorId);
      setColor(eventToEdit.color || LOCAL_COLORS[0]);
    } else {
      const d = defaultDate || new Date();
      const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
      const s = hasTime ? d : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10, 0);
      setTitle("");
      setDescription("");
      setAllDay(Boolean(defaultAllDay));
      setStart(format(s, defaultAllDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm"));
      setEnd(format(defaultAllDay ? s : addHours(s, 1), defaultAllDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm"));
      setCalendarId(defaultCalendarId || calendars[0]?.id || "");
      setColorId(null);
      setColor(LOCAL_COLORS[0]);
    }
  }, [eventToEdit, defaultDate, defaultAllDay, isOpen, defaultCalendarId, calendars]);

  if (!isOpen) return null;

  const readOnly = Boolean(eventToEdit?.readOnly);

  const toggleAllDay = (next: boolean) => {
    setAllDay(next);
    if (next) {
      setStart(start.slice(0, 10));
      setEnd((end || start).slice(0, 10));
    } else {
      setStart(`${start.slice(0, 10)}T10:00`);
      setEnd(`${(end || start).slice(0, 10)}T11:00`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !start || readOnly) return;

    setIsSubmitting(true);
    try {
      const url = eventToEdit ? `/api/calendar/${eventToEdit.id}` : "/api/calendar";
      const method = eventToEdit ? "PUT" : "POST";

      const body = {
        title: title.trim(),
        description: description.trim() || null,
        allDay,
        // all-day: plain inclusive dates; timed: ISO timestamps
        startDate: allDay ? start.slice(0, 10) : new Date(start).toISOString(),
        endDate: allDay ? (end || start).slice(0, 10) : new Date(end || start).toISOString(),
        ...(isGoogle ? { calendarId, colorId } : { color }),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        onSave();
        onClose();
      } else {
        const data = await res.json();
        alert(data.error || "Termin konnte nicht gespeichert werden");
      }
    } catch (err: any) {
      alert("Fehler: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!eventToEdit || readOnly) return;
    if (!confirm("Termin wirklich löschen?")) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/calendar/${eventToEdit.id}`, { method: "DELETE" });
      if (res.ok) {
        onSave();
        onClose();
      } else {
        const data = await res.json();
        alert(data.error || "Löschen fehlgeschlagen");
      }
    } catch (err: any) {
      alert("Fehler beim Löschen: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const inputCls =
    "w-full px-3.5 py-2 text-xs bg-surface-50 border border-border rounded-xl text-foreground focus:outline-none focus:border-accent disabled:opacity-60";
  const selectedCalendarColor = calendars.find((c) => c.id === calendarId)?.color;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface-100 border border-border rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-50">
          <div className="flex items-center gap-2">
            {readOnly ? <Lock className="w-4 h-4 text-zinc-400" /> : <CalendarIcon className="w-4 h-4 text-accent" />}
            <h3 className="text-sm font-semibold text-foreground">
              {readOnly ? "Termin (nur lesen)" : eventToEdit ? "Termin bearbeiten" : "Neuer Termin"}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-foreground rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Titel</label>
            <input
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. Deep Work: System Design"
              required
              disabled={readOnly}
              className={inputCls}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => toggleAllDay(e.target.checked)}
              disabled={readOnly}
              className="accent-[var(--accent)]"
            />
            Ganztägig
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Beginn</label>
              <input
                type={allDay ? "date" : "datetime-local"}
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
                disabled={readOnly}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Ende</label>
              <input
                type={allDay ? "date" : "datetime-local"}
                value={end}
                min={start}
                onChange={(e) => setEnd(e.target.value)}
                required
                disabled={readOnly}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          {isGoogle && (
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Kalender</label>
              {readOnly ? (
                <div className="text-xs text-zinc-300">{eventToEdit?.calendarName}</div>
              ) : (
                <select value={calendarId} onChange={(e) => setCalendarId(e.target.value)} className={inputCls}>
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Color */}
          {!readOnly && (
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Farbe</label>
              <div className="flex flex-wrap items-center gap-2">
                {isGoogle ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setColorId(null)}
                      className={`h-6 px-2 rounded-full text-[10px] font-medium border transition-all ${
                        colorId === null ? "border-white/60 text-foreground" : "border-border text-zinc-400 hover:text-foreground"
                      }`}
                      title="Farbe des Kalenders verwenden"
                    >
                      <span className="inline-block w-2 h-2 rounded-full mr-1 align-middle" style={{ backgroundColor: selectedCalendarColor || "#3b82f6" }} />
                      Kalender
                    </button>
                    {GOOGLE_EVENT_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => setColorId(c.id)}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          colorId === c.id ? "scale-125 ring-2 ring-white/50" : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </>
                ) : (
                  LOCAL_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        color === c ? "scale-125 ring-2 ring-white/50" : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">
              Beschreibung <span className="text-zinc-500 font-normal">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={readOnly}
              rows={3}
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="flex items-center gap-1">
              {eventToEdit && !readOnly && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? "Löschen..." : "Löschen"}</span>
                </button>
              )}
              {eventToEdit?.htmlLink && (
                <a
                  href={eventToEdit.htmlLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 px-2 py-1.5 text-xs text-zinc-400 hover:text-foreground rounded-lg"
                  title="In Google Calendar öffnen"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs text-zinc-400 hover:text-foreground hover:bg-surface-200 rounded-lg transition-colors"
              >
                {readOnly ? "Schließen" : "Abbrechen"}
              </button>
              {!readOnly && (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-lg shadow-glow-sm transition-all disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? "Speichern..." : "Speichern"}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
