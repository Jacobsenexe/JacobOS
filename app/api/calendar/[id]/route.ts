export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { parseInputDate } from "@/lib/utils";
import { decodeGoogleId, deleteEvent, isAuthError, moveEvent, updateEvent } from "@/lib/google";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { title, description, startDate, endDate, allDay, color, colorId, calendarId } = body;
    const google = decodeGoogleId(params.id);

    if (google) {
      let currentCalendar = google.calendarId;
      if (calendarId && calendarId !== google.calendarId) {
        await moveEvent(google.calendarId, google.eventId, calendarId);
        currentCalendar = calendarId;
      }
      await updateEvent(currentCalendar, google.eventId, {
        title: title?.trim() || "(Ohne Titel)",
        description,
        startDate,
        endDate: endDate || startDate,
        allDay: Boolean(allDay),
        colorId,
      });
      return NextResponse.json({ success: true });
    }

    const existing = await prisma.calendarEvent.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const updated = await prisma.calendarEvent.update({
      where: { id: params.id },
      data: {
        ...(title ? { title: title.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(startDate ? { startDate: parseInputDate(startDate) } : {}),
        ...(endDate ? { endDate: parseInputDate(endDate) } : {}),
        ...(allDay !== undefined ? { allDay: Boolean(allDay) } : {}),
        ...(color ? { color } : {}),
      },
    });
    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: isAuthError(err) ? 401 : 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const google = decodeGoogleId(params.id);
    if (google) {
      await deleteEvent(google.calendarId, google.eventId);
    } else {
      await prisma.calendarEvent.delete({ where: { id: params.id } });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: isAuthError(err) ? 401 : 500 });
  }
}
