"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { EventModal, CalendarEventItem, WritableCalendar } from "@/components/calendar/EventModal";
import { Calendar as CalendarIcon, Plus, RefreshCw, ChevronLeft, ChevronRight, Clock, AlertCircle } from "lucide-react";
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfDay,
  eachDayOfInterval,
  format,
  addDays,
  subDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  setHours,
  differenceInMinutes,
} from "date-fns";

type CalendarViewMode = "week" | "month" | "agenda";

const HOUR_HEIGHT = 48; // px per hour in week view

/** Does the event touch the given day? (all-day end dates are inclusive) */
function occursOn(ev: CalendarEventItem, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const s = new Date(ev.startDate);
  const e = new Date(ev.endDate);
  if (ev.allDay) return startOfDay(s) <= dayStart && startOfDay(e) >= dayStart;
  if (e.getTime() === s.getTime()) return s >= dayStart && s < dayEnd;
  return s < dayEnd && e > dayStart;
}

interface PositionedEvent {
  ev: CalendarEventItem;
  top: number;
  height: number;
  lane: number;
  lanes: number;
}

/** Lays out timed events of one day into side-by-side lanes when they overlap. */
function layoutDay(events: CalendarEventItem[], day: Date): PositionedEvent[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const segs = events
    .map((ev) => {
      const s = new Date(Math.max(new Date(ev.startDate).getTime(), dayStart.getTime()));
      const e = new Date(Math.min(new Date(ev.endDate).getTime(), dayEnd.getTime()));
      const startMin = differenceInMinutes(s, dayStart);
      const endMin = Math.max(startMin + 20, differenceInMinutes(e, dayStart)); // min. visible height
      return { ev, startMin, endMin };
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const result: PositionedEvent[] = [];
  let cluster: { seg: (typeof segs)[0]; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    const lanes = laneEnds.length || 1;
    cluster.forEach(({ seg, lane }) =>
      result.push({
        ev: seg.ev,
        top: (seg.startMin / 60) * HOUR_HEIGHT,
        height: ((seg.endMin - seg.startMin) / 60) * HOUR_HEIGHT,
        lane,
        lanes,
      })
    );
    cluster = [];
    laneEnds = [];
  };

  for (const seg of segs) {
    if (seg.startMin >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= seg.startMin);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(seg.endMin);
    } else {
      laneEnds[lane] = seg.endMin;
    }
    cluster.push({ seg, lane });
    clusterEnd = Math.max(clusterEnd, seg.endMin);
  }
  flush();
  return result;
}

export default function CalendarPage() {
  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [source, setSource] = useState<"google" | "local">("local");
  const [googleExpired, setGoogleExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [calendars, setCalendars] = useState<WritableCalendar[]>([]);
  const [defaultCalendarId, setDefaultCalendarId] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<CalendarEventItem | null>(null);
  const [modalDate, setModalDate] = useState<Date>(new Date());
  const [modalAllDay, setModalAllDay] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Visible ranges
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const monthGridStart = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
  const monthGridEnd = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
  const monthDays = eachDayOfInterval({ start: monthGridStart, end: monthGridEnd });

  const range = useMemo(() => {
    if (viewMode === "week") return { start: weekStart, end: addDays(weekStart, 7) };
    if (viewMode === "month") return { start: monthGridStart, end: addDays(monthGridEnd, 1) };
    const s = startOfDay(currentDate);
    return { start: s, end: addDays(s, 30) };
  }, [viewMode, currentDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadEvents = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const qs = `start=${range.start.toISOString()}&end=${range.end.toISOString()}`;
      const res = await fetch(`/api/calendar?${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Termine konnten nicht geladen werden");
      setEvents(data.events || []);
      setSource(data.source || "local");
      setGoogleExpired(Boolean(data.googleExpired));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsRefreshing(false);
    }
  }, [range]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Writable calendars for the modal (Google only)
  useEffect(() => {
    if (source !== "google") return;
    fetch("/api/google/calendars")
      .then((r) => r.json())
      .then((d) => {
        setCalendars((d.calendars || []).filter((c: any) => !c.readOnly));
        setDefaultCalendarId(d.defaultCalendarId || null);
      })
      .catch(() => {});
  }, [source]);

  // Now-line tick + initial scroll to 07:00
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (viewMode === "week" && scrollRef.current) scrollRef.current.scrollTop = 7 * HOUR_HEIGHT;
  }, [viewMode]);

  const handlePrev = () => {
    if (viewMode === "week") setCurrentDate(subWeeks(currentDate, 1));
    else if (viewMode === "month") setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 7));
  };
  const handleNext = () => {
    if (viewMode === "week") setCurrentDate(addWeeks(currentDate, 1));
    else if (viewMode === "month") setCurrentDate(addMonths(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 7));
  };

  const openCreateModal = (date?: Date, allDay = false) => {
    setEventToEdit(null);
    setModalDate(date || new Date());
    setModalAllDay(allDay);
    setIsModalOpen(true);
  };
  const openEditModal = (event: CalendarEventItem) => {
    setEventToEdit(event);
    setIsModalOpen(true);
  };

  const allDayEvents = events.filter((e) => e.allDay);
  const timedEvents = events.filter((e) => !e.allDay);
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold text-foreground tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-accent" />
            <span>Calendar & Schedule</span>
          </h2>
          <div className="flex items-center gap-2 mt-1">
            {source === "google" ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Synced with Google · Notion Calendar
              </span>
            ) : (
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-800 border border-border text-[11px] font-medium text-zinc-400 hover:text-foreground"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                Lokaler Modus · Google Calendar verbinden
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 rounded-xl bg-surface-100 border border-border">
            {(["week", "month", "agenda"] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                  viewMode === mode ? "bg-surface-200 text-foreground font-semibold shadow-sm" : "text-zinc-400 hover:text-foreground"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-surface-100 border border-border rounded-xl p-1">
            <button onClick={handlePrev} className="p-1 rounded-lg text-zinc-400 hover:text-foreground hover:bg-surface-200">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-foreground hover:bg-surface-200 rounded-lg"
            >
              Today
            </button>
            <button onClick={handleNext} className="p-1 rounded-lg text-zinc-400 hover:text-foreground hover:bg-surface-200">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-xs font-mono font-medium text-foreground px-2">
            {viewMode === "month"
              ? format(currentDate, "MMMM yyyy")
              : viewMode === "week"
              ? `${format(weekDays[0], "MMM d")} - ${format(weekDays[6], "MMM d, yyyy")}`
              : `${format(range.start, "MMM d")} - ${format(subDays(range.end, 1), "MMM d, yyyy")}`}
          </span>

          <button
            onClick={loadEvents}
            disabled={isRefreshing}
            className="p-2 text-zinc-400 hover:text-foreground bg-surface-100 border border-border rounded-xl hover:border-zinc-700 transition-colors"
            title="Neu laden"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-accent" : ""}`} />
          </button>

          <button
            onClick={() => openCreateModal()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent-foreground bg-accent hover:opacity-90 rounded-xl shadow-glow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Event</span>
          </button>
        </div>
      </div>

      {(googleExpired || error) && (
        <div className="p-3 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {googleExpired ? (
            <span>
              Google-Anmeldung abgelaufen. Es werden lokale Termine angezeigt.{" "}
              <Link href="/settings" className="underline">Neu verbinden</Link>
            </span>
          ) : (
            <span>{error}</span>
          )}
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === "week" && (
        <div className="rounded-2xl bg-surface-100 border border-border overflow-hidden shadow-2xl">
          {/* Day headers */}
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-surface-50 text-xs font-mono">
            <div className="border-r border-border" />
            {weekDays.map((day) => (
              <div key={day.toISOString()} className={`p-3 text-center border-r last:border-r-0 border-border ${isToday(day) ? "bg-accent/10" : ""}`}>
                <div className="text-[11px] text-zinc-400 uppercase">{format(day, "EEE")}</div>
                <div className={`text-sm font-bold mt-0.5 ${isToday(day) ? "text-accent" : "text-foreground"}`}>{format(day, "d")}</div>
              </div>
            ))}
          </div>

          {/* All-day row */}
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-surface-50/60">
            <div className="p-1.5 border-r border-border text-[10px] font-mono text-zinc-500 text-right">ganzt.</div>
            {weekDays.map((day) => (
              <div
                key={day.toISOString()}
                onClick={() => openCreateModal(day, true)}
                className="p-1 min-h-[30px] border-r last:border-r-0 border-border/40 space-y-1 cursor-pointer hover:bg-surface-200/40"
              >
                {allDayEvents.filter((ev) => occursOn(ev, day)).map((ev) => (
                  <div
                    key={ev.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(ev);
                    }}
                    className="px-1.5 py-0.5 rounded text-[11px] font-medium text-white truncate"
                    style={{ backgroundColor: ev.color }}
                    title={ev.title}
                  >
                    {ev.title}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Hour grid */}
          <div ref={scrollRef} className="max-h-[620px] overflow-y-auto">
            <div className="grid grid-cols-[56px_repeat(7,1fr)] relative" style={{ height: 24 * HOUR_HEIGHT }}>
              {/* Hour labels */}
              <div className="border-r border-border">
                {hours.map((h) => (
                  <div key={h} className="pr-2 text-right text-[11px] font-mono text-zinc-500 -translate-y-2" style={{ height: HOUR_HEIGHT }}>
                    {h === 0 ? "" : `${h.toString().padStart(2, "0")}:00`}
                  </div>
                ))}
              </div>

              {weekDays.map((day) => {
                const positioned = layoutDay(timedEvents.filter((ev) => occursOn(ev, day)), day);
                const today = isToday(day);
                return (
                  <div key={day.toISOString()} className="relative border-r last:border-r-0 border-border/40">
                    {/* clickable hour slots */}
                    {hours.map((h) => (
                      <div
                        key={h}
                        onClick={() => openCreateModal(setHours(startOfDay(day), h))}
                        className="border-b border-border/40 hover:bg-surface-200/40 cursor-pointer"
                        style={{ height: HOUR_HEIGHT }}
                      />
                    ))}

                    {/* events */}
                    {positioned.map(({ ev, top, height, lane, lanes }) => (
                      <div
                        key={ev.id}
                        onClick={() => openEditModal(ev)}
                        className="absolute rounded-md px-1.5 py-1 text-[11px] text-white shadow-sm overflow-hidden cursor-pointer hover:brightness-110 border border-black/20"
                        style={{
                          top,
                          height,
                          left: `calc(${(lane / lanes) * 100}% + 2px)`,
                          width: `calc(${100 / lanes}% - 4px)`,
                          backgroundColor: ev.color,
                        }}
                        title={`${ev.title} (${format(new Date(ev.startDate), "HH:mm")} - ${format(new Date(ev.endDate), "HH:mm")})`}
                      >
                        <div className="font-semibold truncate leading-tight">{ev.title}</div>
                        {height >= 32 && (
                          <div className="opacity-80 font-mono text-[10px]">
                            {format(new Date(ev.startDate), "HH:mm")} - {format(new Date(ev.endDate), "HH:mm")}
                          </div>
                        )}
                      </div>
                    ))}

                    {/* now line */}
                    {today && (
                      <div
                        className="absolute left-0 right-0 h-px bg-red-500 pointer-events-none z-10"
                        style={{ top: (differenceInMinutes(now, startOfDay(now)) / 60) * HOUR_HEIGHT }}
                      >
                        <span className="absolute -left-1 -top-1 w-2 h-2 rounded-full bg-red-500" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MONTH VIEW */}
      {viewMode === "month" && (
        <div className="rounded-2xl bg-surface-100 border border-border overflow-hidden shadow-2xl">
          <div className="grid grid-cols-7 border-b border-border bg-surface-50 text-xs font-mono text-center text-zinc-400 py-2.5">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name) => (
              <div key={name}>{name}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 auto-rows-fr">
            {monthDays.map((day) => {
              const dayEvents = events
                .filter((ev) => occursOn(ev, day))
                .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.startDate.localeCompare(b.startDate));
              return (
                <div
                  key={day.toISOString()}
                  onClick={() => openCreateModal(day)}
                  className={`min-h-[110px] p-2 border-b border-r border-border hover:bg-surface-200/30 transition-colors cursor-pointer flex flex-col ${
                    !isSameMonth(day, currentDate) ? "opacity-30 bg-surface-50/50" : ""
                  } ${isToday(day) ? "bg-accent/5" : ""}`}
                >
                  <span
                    className={`self-start text-xs font-mono font-semibold rounded-md px-1.5 py-0.5 ${
                      isToday(day) ? "bg-accent text-accent-foreground font-bold" : "text-zinc-400"
                    }`}
                  >
                    {format(day, "d")}
                  </span>
                  <div className="space-y-1 mt-1 overflow-hidden">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(ev);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-medium truncate ${ev.allDay ? "text-white" : "text-zinc-200 flex items-center gap-1"}`}
                        style={ev.allDay ? { backgroundColor: ev.color } : undefined}
                      >
                        {!ev.allDay && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: ev.color }} />}
                        {!ev.allDay && <span className="font-mono text-zinc-500">{format(new Date(ev.startDate), "HH:mm")}</span>}
                        <span className="truncate">{ev.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-zinc-500 pl-1 font-mono">+{dayEvents.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AGENDA VIEW */}
      {viewMode === "agenda" && (
        <div className="p-6 rounded-2xl bg-surface-100 border border-border shadow-2xl space-y-5">
          {events.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-500">Keine Termine in den nächsten 30 Tagen.</div>
          ) : (
            eachDayOfInterval({ start: range.start, end: subDays(range.end, 1) })
              .map((day) => ({ day, items: events.filter((ev) => occursOn(ev, day)) }))
              .filter((g) => g.items.length > 0)
              .map(({ day, items }) => (
                <div key={day.toISOString()} className="space-y-2">
                  <div className={`text-xs font-mono uppercase tracking-wider ${isToday(day) ? "text-accent" : "text-zinc-500"}`}>
                    {isToday(day) ? "Heute · " : ""}
                    {format(day, "EEEE, d. MMMM")}
                  </div>
                  {items.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => openEditModal(ev)}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-surface-50 border border-border hover:border-zinc-700 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ev.color }} />
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-foreground truncate">{ev.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-zinc-500" />
                            <span>
                              {ev.allDay
                                ? "Ganztägig"
                                : `${format(new Date(ev.startDate), "HH:mm")} - ${format(new Date(ev.endDate), "HH:mm")}`}
                            </span>
                          </div>
                        </div>
                      </div>
                      {ev.calendarName && (
                        <span className="px-2 py-0.5 rounded bg-surface-200 text-[10px] font-mono text-zinc-400 shrink-0">
                          {ev.calendarName}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ))
          )}
        </div>
      )}

      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={loadEvents}
        eventToEdit={eventToEdit}
        defaultDate={modalDate}
        defaultAllDay={modalAllDay}
        isGoogle={source === "google"}
        calendars={calendars}
        defaultCalendarId={defaultCalendarId}
      />
    </div>
  );
}
