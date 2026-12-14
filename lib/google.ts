import { google, calendar_v3 } from "googleapis";
import { addDays, format, parseISO, subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { colorIdToHex } from "@/lib/google-colors";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
];

/** Unified event shape returned to the frontend (Google or local). */
export interface CalendarEventDTO {
  id: string; // Google: "g_" + base64url(calendarId \n eventId); local: cuid
  source: "google" | "local";
  title: string;
  description: string | null;
  startDate: string; // ISO for timed events, "yyyy-MM-ddT00:00:00" (local) for all-day
  endDate: string; // all-day: inclusive last day, same format
  allDay: boolean;
  color: string;
  colorId: string | null;
  calendarId: string | null;
  calendarName: string | null;
  readOnly: boolean;
  htmlLink?: string | null;
}

export interface EventInput {
  title: string;
  description?: string | null;
  startDate: string; // ISO datetime, or "yyyy-MM-dd" when allDay
  endDate: string; // ISO datetime, or inclusive "yyyy-MM-dd" when allDay
  allDay?: boolean;
  colorId?: string | null;
}

export class GoogleNotConnectedError extends Error {
  constructor(msg = "Google Calendar is not connected") {
    super(msg);
  }
}

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function resolveRedirectUri(req?: Request): string {
  if (process.env.GOOGLE_REDIRECT_URI) {
    return process.env.GOOGLE_REDIRECT_URI;
  }
  if (req) {
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || req.headers.get("host")?.trim();
    if (host) {
      const proto = forwardedProto || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host}/api/google/callback`;
    }
    return `${new URL(req.url).origin}/api/google/callback`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/api/google/callback`;
  }
  return "http://localhost:3000/api/google/callback";
}

export function createOAuthClient(redirectUri?: string) {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri || resolveRedirectUri()
  );
}

export function getAuthUrl(redirectUri?: string): string {
  return createOAuthClient(redirectUri).generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // always return a refresh token
    scope: GOOGLE_SCOPES,
  });
}

export async function getGoogleConfig() {
  return prisma.googleConfig.findUnique({ where: { id: "default" } });
}

export function encodeGoogleId(calendarId: string, eventId: string): string {
  return "g_" + Buffer.from(`${calendarId}\n${eventId}`).toString("base64url");
}

export function decodeGoogleId(id: string): { calendarId: string; eventId: string } | null {
  if (!id.startsWith("g_")) return null;
  const [calendarId, eventId] = Buffer.from(id.slice(2), "base64url").toString().split("\n");
  if (!calendarId || !eventId) return null;
  return { calendarId, eventId };
}

/** OAuth client with stored credentials; persists refreshed access tokens automatically. */
export async function getAuthedClient() {
  if (!isGoogleConfigured()) return null;
  const config = await getGoogleConfig();
  if (!config?.refreshToken) return null;

  const client = createOAuthClient();
  client.setCredentials({
    refresh_token: config.refreshToken,
    access_token: config.accessToken ?? undefined,
    expiry_date: config.tokenExpiry ? config.tokenExpiry.getTime() : undefined,
  });

  client.on("tokens", (tokens) => {
    prisma.googleConfig
      .update({
        where: { id: "default" },
        data: {
          ...(tokens.access_token ? { accessToken: tokens.access_token } : {}),
          ...(tokens.expiry_date ? { tokenExpiry: new Date(tokens.expiry_date) } : {}),
          ...(tokens.refresh_token ? { refreshToken: tokens.refresh_token } : {}),
        },
      })
      .catch((e) => console.error("Failed to persist refreshed Google token:", e));
  });

  return client;
}

async function getCalendarApi(): Promise<calendar_v3.Calendar> {
  const auth = await getAuthedClient();
  if (!auth) throw new GoogleNotConnectedError();
  return google.calendar({ version: "v3", auth });
}

/** Detects revoked/expired refresh tokens (e.g. 7-day expiry in "Testing" mode). */
export function isAuthError(err: any): boolean {
  const msg = String(err?.message || "") + JSON.stringify(err?.response?.data || "");
  return msg.includes("invalid_grant") || err?.code === 401 || err?.response?.status === 401;
}

export async function listCalendars() {
  const cal = await getCalendarApi();
  const res = await cal.calendarList.list({ maxResults: 250 });
  return (res.data.items || []).map((c) => ({
    id: c.id!,
    name: c.summaryOverride || c.summary || c.id!,
    color: c.backgroundColor || "#3b82f6",
    primary: Boolean(c.primary),
    accessRole: c.accessRole || "reader",
    readOnly: !(c.accessRole === "owner" || c.accessRole === "writer"),
  }));
}

function parseSelected(config: { selectedCalendarIds: string } | null): string[] {
  try {
    const ids = JSON.parse(config?.selectedCalendarIds || "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function mapEvent(
  ev: calendar_v3.Schema$Event,
  calendar: { id: string; name: string; color: string; readOnly: boolean }
): CalendarEventDTO | null {
  if (!ev.id || ev.status === "cancelled") return null;
  const allDay = Boolean(ev.start?.date && !ev.start?.dateTime);

  let startDate: string;
  let endDate: string;
  if (allDay) {
    // Google's all-day end date is exclusive -> convert to inclusive last day
    startDate = `${ev.start!.date}T00:00:00`;
    const endExclusive = ev.end?.date ? parseISO(ev.end.date) : addDays(parseISO(ev.start!.date!), 1);
    endDate = `${format(subDays(endExclusive, 1), "yyyy-MM-dd")}T00:00:00`;
  } else {
    startDate = new Date(ev.start!.dateTime!).toISOString();
    endDate = new Date(ev.end?.dateTime || ev.start!.dateTime!).toISOString();
  }

  return {
    id: encodeGoogleId(calendar.id, ev.id),
    source: "google",
    title: ev.summary || "(Ohne Titel)",
    description: ev.description || null,
    startDate,
    endDate,
    allDay,
    color: colorIdToHex(ev.colorId) || calendar.color,
    colorId: ev.colorId || null,
    calendarId: calendar.id,
    calendarName: calendar.name,
    readOnly: calendar.readOnly,
    htmlLink: ev.htmlLink,
  };
}

/** Live events from all selected calendars within [timeMin, timeMax]. */
export async function listEvents(timeMin: Date, timeMax: Date): Promise<CalendarEventDTO[]> {
  const cal = await getCalendarApi();
  const config = await getGoogleConfig();
  const calendars = await listCalendars();

  let selected = parseSelected(config);
  if (selected.length === 0) {
    const primary = calendars.find((c) => c.primary);
    selected = primary ? [primary.id] : [];
  }

  const targets = calendars.filter((c) => selected.includes(c.id));
  const results = await Promise.all(
    targets.map(async (c) => {
      try {
        const items: calendar_v3.Schema$Event[] = [];
        let pageToken: string | undefined;
        do {
          const res = await cal.events.list({
            calendarId: c.id,
            timeMin: timeMin.toISOString(),
            timeMax: timeMax.toISOString(),
            singleEvents: true, // expand recurring events
            orderBy: "startTime",
            maxResults: 2500,
            pageToken,
          });
          items.push(...(res.data.items || []));
          pageToken = res.data.nextPageToken || undefined;
        } while (pageToken);
        return items.map((ev) => mapEvent(ev, c)).filter(Boolean) as CalendarEventDTO[];
      } catch (err) {
        if (isAuthError(err)) throw err;
        console.error(`Failed to load calendar ${c.id}:`, (err as any)?.message);
        return [];
      }
    })
  );

  return results.flat().sort((a, b) => a.startDate.localeCompare(b.startDate));
}

function toGoogleTimes(input: EventInput) {
  if (input.allDay) {
    const start = input.startDate.slice(0, 10);
    const lastDay = (input.endDate || input.startDate).slice(0, 10);
    const endExclusive = format(addDays(parseISO(lastDay < start ? start : lastDay), 1), "yyyy-MM-dd");
    return { start: { date: start, dateTime: null }, end: { date: endExclusive, dateTime: null } };
  }
  const start = new Date(input.startDate);
  let end = new Date(input.endDate || input.startDate);
  if (end <= start) end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    start: { dateTime: start.toISOString(), date: null },
    end: { dateTime: end.toISOString(), date: null },
  };
}

export async function createEvent(calendarId: string, input: EventInput) {
  const cal = await getCalendarApi();
  const res = await cal.events.insert({
    calendarId,
    requestBody: {
      summary: input.title,
      description: input.description || undefined,
      colorId: input.colorId || undefined,
      ...toGoogleTimes(input),
    },
  });
  return res.data;
}

export async function updateEvent(calendarId: string, eventId: string, input: EventInput) {
  const cal = await getCalendarApi();
  const res = await cal.events.patch({
    calendarId,
    eventId,
    requestBody: {
      summary: input.title,
      description: input.description ?? "",
      colorId: input.colorId ?? null,
      ...toGoogleTimes(input),
    },
  });
  return res.data;
}

/** Moves an event to another calendar (used when the user changes the calendar in the modal). */
export async function moveEvent(calendarId: string, eventId: string, destination: string) {
  const cal = await getCalendarApi();
  const res = await cal.events.move({ calendarId, eventId, destination });
  return res.data;
}

export async function deleteEvent(calendarId: string, eventId: string) {
  const cal = await getCalendarApi();
  await cal.events.delete({ calendarId, eventId });
}

export async function disconnectGoogle() {
  const config = await getGoogleConfig();
  if (config?.refreshToken) {
    try {
      await createOAuthClient().revokeToken(config.refreshToken);
    } catch {
      // token may already be invalid – ignore
    }
  }
  await prisma.googleConfig.upsert({
    where: { id: "default" },
    update: { refreshToken: null, accessToken: null, tokenExpiry: null, email: null },
    create: { id: "default" },
  });
}
