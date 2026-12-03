# JacobOS — Personal Life Operating System

A modern, minimalist web application built with **Next.js 14**, **TypeScript**, **Tailwind CSS**, and **SQLite (Prisma)** designed to manage your life, focus, learning, and schedule.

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
4. Kopiere `.env.example` nach `.env`, trage `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET` ein und starte den Server neu.
5. Öffne in JacobOS **Settings → Google Calendar · Notion Calendar**, klicke auf **Mit Google verbinden**, wähle die anzuzeigenden Kalender sowie deinen Standard-Kalender für neue Termine aus.

---

## 🖥️ Fedora GNOME Top-Bar Anzeige

Sobald in JacobOS eine Focus-Session läuft, zeigt die lokale GNOME-Shell-Extension `jacobos-timer@local` das aktive Thema samt Live-Stoppuhr direkt oben in deiner Fedora-Leiste an (inklusive Klick-Menü für **Pausieren / Fortsetzen** und **JacobOS öffnen**).

### Installieren & Aktivieren
```bash
./gnome-extension/install.sh
```
> **Hinweis (Wayland):** Falls GNOME Shell die neue Extension beim ersten Installieren noch nicht erkennt, melde dich einmal kurz ab und wieder an und aktiviere sie danach mit:
> ```bash
> gnome-extensions enable jacobos-timer@local
> ```

### Deinstallieren
```bash
./gnome-extension/uninstall.sh
```
