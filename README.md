# JacobOS — Personal Life Operating System

A modern, minimalist web application built with **Next.js 14**, **TypeScript**, **Tailwind CSS**, and **PostgreSQL (Prisma)** designed to manage your life, focus, learning, and schedule.

---

## ✨ Core Features

1. **⏱️ Reverse Timeblocking (Stopwatch & Break Alerts)**
   - Count-up focus timer starting at `00:00:00`.
   - Pick a learning **Theme** and specific **Project / Subtopic**.
   - Configurable break intervals (e.g. 25m, 45m, 50m, 60m) with browser notifications.
   - When finishing a session, log reflection notes and accomplishments.
   - Persistent timer state that keeps running across page navigation.

2. **📊 Comprehensive Analytics Dashboard**
   - **KPI Metrics**: Total focus hours (all-time, this week, today), daily streak, top theme, and completed sessions.
   - **Time Distribution**: Interactive donut chart breaking down time across themes, plus a horizontal bar chart of top projects.
   - **Daily Focus Trend**: 14-day activity chart showing hours invested per day.
   - **Consistency Heatmap**: GitHub-style 365-day focus activity grid.
   - **Recent Sessions Feed**: Chronological log with quick deletion and reflection notes.
   - **Blank Slate Onboarding**: Clean, friendly empty state guiding you on your first theme and focus session.

3. **📅 Two-Way Google Calendar · Notion Calendar & Schedule**
   - **Multi-View Modes**:
     - **Week View**: Hourly timeline grid (00:00–24:00) with 7-day columns, all-day row, and side-by-side overlapping event lanes.
     - **Month View**: Calendar grid with event indicators and color tags.
     - **Agenda View**: Focused chronological timeline of upcoming events.
   - **Two-Way Synchronization**: Native Notion Calendar displays your connected Google Calendar accounts—so JacobOS connects directly to the Google Calendar API. Creating, editing, rescheduling, or deleting events in JacobOS updates Google Calendar and Notion Calendar immediately.
   - **Local Mode Fallback**: Full local event support if Google Calendar is not yet connected.

4. **🎨 Tech Aesthetic Themes**
   - Linear / Raycast-inspired developer dark aesthetic with deep black backgrounds and subtle glowing borders.
   - Five switchable palettes:
     - **Linear Dark** (Default)
     - **OLED Pure Black**
     - **Tokyo Night**
     - **Nord Frost**
     - **Cyberpunk 2077**
   - Global `Cmd+K` / `Ctrl+K` Command Palette for rapid keyboard navigation and actions.

---

## 🚀 Getting Started

### 1. Install & Setup
```bash
cp .env.example .env
# DATABASE_URL (PostgreSQL) sowie optional BETTER_AUTH_SECRET & AUTH_SETUP_TOKEN in .env eintragen
npm install
npx prisma db push
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build & Run Production
```bash
npm run build
npm start
```

---

## ⚙️ Google Calendar / Notion Calendar verbinden

Die native Notion Calendar App speichert Termine im verbundenen Google-Konto. Um Zwei-Wege-Sync zu aktivieren, braucht JacobOS einmalig eine Google OAuth Client-ID:

1. Öffne die [Google Cloud Console](https://console.cloud.google.com/), lege ein neues Projekt an (oder wähle ein bestehendes) und aktiviere die **Google Calendar API** unter **APIs & Services → Library**.
2. Richte unter **APIs & Services → OAuth consent screen** den Zustimmungsbildschirm ein (User Type: **External**) und trage deine eigene E-Mail-Adresse unter **Test users** ein.
   > **Hinweis:** Im Status **„Testing“** laufen Refresh-Tokens nach **7 Tagen** ab, sodass du dich danach neu anmelden musst. Wenn du die App unter *OAuth consent screen* auf **„In Production“** stellst (ohne Google-Verifizierung einzureichen), bleiben Tokens dauerhaft gültig — beim Login erscheint dann einmalig ein Warnhinweis „App nicht verifiziert“, den du über *Erweitert* bestätigen kannst.
3. Erstelle unter **APIs & Services → Credentials → Create Credentials → OAuth client ID** eine Client-ID vom Typ **Web application** und füge unter **Authorized redirect URIs** hinzu:
   ```
   http://localhost:3000/api/google/callback
   ```
   *(Für die Cloud-Version zusätzlich `https://<deine-vercel-domain>/api/google/callback` eintragen.)*
4. Kopiere `.env.example` nach `.env`, trage `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET` ein (`GOOGLE_REDIRECT_URI` kann leer bleiben, wenn sie dynamisch aus der Domain ermittelt werden soll) und starte den Server neu.
5. Öffne in JacobOS **Settings → Google Calendar · Notion Calendar**, klicke auf **Mit Google verbinden**, wähle die anzuzeigenden Kalender sowie deinen Standard-Kalender für neue Termine aus.

---

## ☁️ Cloud-Deployment (Vercel + Neon Postgres)

Damit du am Laptop entwickeln und JacobOS auf deinem PC (oder Handy) jederzeit im Browser bzw. als Desktop-App nutzen kannst:

1. **Repo zu GitHub pushen** (`git push`).
2. **Auf [vercel.com](https://vercel.com/) einloggen**, auf **Add New → Project** klicken und das `JacobOS`-Repository importieren.
3. **Kostenlose Postgres-Datenbank verbinden:** Im Vercel-Projekt unter **Storage → Create Database → Neon (Postgres)** anlegen und mit dem Projekt verknüpfen (Vercel setzt `DATABASE_URL` und `DATABASE_URL_UNPOOLED` automatisch).
4. **Environment Variables in Vercel setzen** (*Settings → Environment Variables*):
   - `BETTER_AUTH_SECRET` — langer Zufallsstring für signierte Better-Auth-Sessions (z. B. via `openssl rand -hex 32`). Ohne diese Variable ist die App in Produktion gesperrt.
   - `AUTH_SETUP_TOKEN` — einmaliger Setup-Token für die Registrierung deines einzigen Besitzer-Accounts & ersten Passkeys (wird automatisch gesperrt, sobald der Account + Passkey existieren).
   - Optional: `BETTER_AUTH_URL` (`https://<deine-domain>.vercel.app`, wird auf Vercel sonst automatisch erkannt).
   - Optional für Google Calendar: `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET` (inkl. `https://<deine-domain>.vercel.app/api/google/callback` in der Google Cloud Console unter *Authorized redirect URIs*).
5. **Deployen:** Vercel nutzt `vercel.json` (`npm run vercel-build`), generiert den Prisma-Client, pusht automatisch das Schema in Neon (`prisma db push`) und baut die App.
6. **Passkey einrichten (Better Auth · Passkey-Only):**
   - Öffne deine Vercel-URL, gib Name, E-Mail, Gerätename und `AUTH_SETUP_TOKEN` ein und verknüpfe deinen **ersten Passkey** (z. B. Fingerabdruck, Windows Hello oder Hardware-Key).
   - Optional kannst du `AUTH_SETUP_TOKEN` danach aus Vercel wieder entfernen (weitere Registrierungen sind ohnehin automatisch gesperrt).
   - Öffne anschließend in JacobOS **Settings → Sicherheit & Passkeys (Better Auth)** auf deinem zweiten Gerät (z. B. PC mit Windows Hello oder Smartphone), um einen **2. Backup-Passkey** hinzuzufügen. Dort kannst du bei Bedarf auch **alle anderen aktiven Sitzungen** abmelden.
7. **Lokale SQLite-Daten importieren (optional):** Falls ein Export in `prisma/sqlite-backup.json` liegt, kannst du ihn einmalig mit deiner Neon-`DATABASE_URL` hochladen:
   ```bash
   DATABASE_URL="postgresql://..." npm run db:import-backup
   ```
8. **Als PC-App installieren (PWA):** Öffne deine Vercel-URL am PC in Chrome/Edge und klicke rechts in der Adressleiste auf **„JacobOS installieren“**, um ein eigenes App-Fenster ohne Browser-Leiste in der Taskleiste zu haben.
