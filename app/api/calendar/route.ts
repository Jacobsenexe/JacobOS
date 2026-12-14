export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { addDays, format, subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { parseInputDate } from "@/lib/utils";
import {
  CalendarEventDTO,
  createEvent,
  encodeGoogleId,
  getGoogleConfig,
  isAuthError,
  isGoogleConfigured,
  listEvents,
} from "@/lib/google";

function localToDTO(ev: any): CalendarEventDTO {
  return {
    id: ev.id,
    source: "local",
    title: ev.title,
    description: ev.description,
    startDate: ev.allDay ? format(ev.startDate, "yyyy-MM-dd'T'00:00:00") : ev.startDate.toISOString(),
    endDate: ev.allDay ? format(ev.endDate, "yyyy-MM-dd'T'00:00:00") : ev.endDate.toISOString(),
    allDay: ev.allDay,
    color: ev.color || "#3b82f6",
    colorId: null,
    calendarId: null,
    calendarName: "Lokal",
    readOnly: false,
  };
}

async function isGoogleConnected() {
  if (!isGoogleConfigured()) return false;
  const config = await getGoogleConfig();
  return Boolean(config?.refreshToken);
}

export async function GET(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  const url = new URL(req.url);
  const now = new Date();
  const start = url.searchParams.get("start") ? new Date(url.searchParams.get("start")!) : subDays(now, 31);
  const end = url.searchParams.get("end") ? new Date(url.searchParams.get("end")!) : addDays(now, 62);

  if (await isGoogleConnected()) {
    try {
      const events = await listEvents(start, end);
      return NextResponse.json({ events, source: "google" });
    } catch (err: any) {
      if (isAuthError(err)) {
        // fall through to local events, but tell the UI the login expired
        const local = await loadLocal(start, end);
        return NextResponse.json({ events: local, source: "local", googleExpired: true });
      }
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  const events = await loadLocal(start, end);
  return NextResponse.json({ events, source: "local" });
}

async function loadLocal(start: Date, end: Date) {
  const rows = await prisma.calendarEvent.findMany({
    where: { startDate: { lte: end }, endDate: { gte: start } },
    orderBy: { startDate: "asc" },
  });
  return rows.map(localToDTO);
}

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { title, description, startDate, endDate, allDay, color, colorId, calendarId } = body;

    if (!title || !startDate) {
      return NextResponse.json({ error: "Title and startDate are required" }, { status: 400 });
    }

    if (await isGoogleConnected()) {
      const config = await getGoogleConfig();
      const targetCalendar = calendarId || config?.defaultCalendarId || "primary";
      const created = await createEvent(targetCalendar, {
        title: title.trim(),
        description,
        startDate,
        endDate: endDate || startDate,
        allDay: Boolean(allDay),
        colorId,
      });
      return NextResponse.json({ id: encodeGoogleId(targetCalendar, created.id!) }, { status: 201 });
    }

    const start = parseInputDate(startDate);
    const end = endDate ? parseInputDate(endDate) : start;
    const event = await prisma.calendarEvent.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        startDate: start,
        endDate: end < start ? start : end,
        allDay: Boolean(allDay),
        color: color || "#3b82f6",
      },
    });
    return NextResponse.json(localToDTO(event), { status: 201 });
  } catch (err: any) {
    const status = isAuthError(err) ? 401 : 500;
    return NextResponse.json({ error: err.message }, { status });
  }
}

