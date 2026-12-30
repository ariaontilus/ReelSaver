# ReelSaver

Android-first app that turns shared Instagram Reels and TikTok links into organized, mappable place saves using Gemini and Supabase.

## Features

- **Android Share Target:** Appears in the native share sheet (`ACTION_SEND`, `text/plain`) for Instagram and TikTok. Handles both cold and warm launches.
- **Metadata & AI Extraction:** Fetches TikTok oEmbed and OpenGraph metadata server-side, then extracts structured place data (name, category, city, address, district, GPS, notes) with Gemini (`gemini-3.5-flash-lite`).
- **Triage & Tracking:** Inbox for incoming saves, Tracker with `To-Do`, `Reminders`, and `Visited` views, category filters (`Cafe`, `Food`, `Stay`, `Shopping`), and CSV export.
- **Interactive Map Canvas:** Pannable grid with reel-thumbnail pins colored by status; tapping a pin opens the location in Google Maps.
- **Auth & Security:** Supabase Auth (email/password) and Postgres with owner-only Row Level Security (RLS).

## Tech Stack

- **Client:** React 19, TypeScript, Tailwind CSS v4, Vite 8
- **Mobile:** Capacitor 8 (Android)
- **Server:** Express 4, `@google/genai`
- **Database / Auth:** Supabase (Postgres + RLS)

## Project Structure

```text
├── android/               # Native Android project (Share intent in MainActivity.java)
├── src/
│   ├── components/        # Auth, Inbox, Tracker, Map, Profile, Detail Sheet, Modals
│   ├── lib/               # Supabase client, CRUD service, extraction client
│   ├── App.tsx            # State, auth session, native share event listener
│   └── types.ts
├── supabase/schema.sql    # Database tables, RLS policies, and grants
├── server.ts              # Express server + /api/extract-reel endpoint
└── capacitor.config.ts
```

## Prerequisites

- Node.js 20+
- Android Studio (for building/running the APK)
- A [Supabase](https://supabase.com) project
- A [Google AI Studio](https://aistudio.google.com/apikey) API key

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env`:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   GEMINI_MODEL="gemini-3.5-flash-lite"

   VITE_SUPABASE_URL="https://your-project.supabase.co"
   VITE_SUPABASE_ANON_KEY="your_supabase_anon_key"

   # Leave blank for web dev; set for Android builds:
   # Emulator: http://10.0.2.2:3001
   # Physical device (same Wi-Fi): http://<PC_LAN_IP>:3001
   # Production: https://your-api-host.com
   VITE_API_BASE_URL=""

   PORT=3001
   ```

3. **Initialize the database**

   Run `supabase/schema.sql` in the Supabase SQL Editor. It creates `places`, `lists`, and `list_items` with owner-only RLS policies and required grants.

4. **Start the dev server**
   ```bash
   npm run dev
   ```
   Health check: `GET /api/health`

## Android Build

After setting `VITE_SUPABASE_*` and `VITE_API_BASE_URL` in `.env`:

```bash
npm run build
npx cap sync android
npx cap open android
```

Wait for Gradle sync in Android Studio, then build or run the app (`Build → Build APK(s)`).

For testing the share intent via ADB:

```bash
adb shell am start -a android.intent.action.SEND -t text/plain \
  --es android.intent.extra.TEXT "Niko Neko Matcha Chinatown KL https://instagram.com/reel/example" \
  com.reelsaver.app/.MainActivity
```

## API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/health` | `GET` | Server status, active Gemini model, key configuration flag. |
| `/api/extract-reel` | `POST` | Accepts `{ url, text, platform }`, fetches link metadata, returns structured place JSON. |

## Scripts

- `npm run dev` — Run Express + Vite middleware dev server.
- `npm run lint` — Type-check with `tsc --noEmit`.
- `npm run build` — Build web bundle (`dist/`) and server bundle (`server.js`).
- `npm start` — Run production server (`node server.js`).

## Deployment

Deploy the repo as a Node web service (e.g., Render or Railway):

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- Set `GEMINI_API_KEY`, `GEMINI_MODEL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in host environment variables.
- Point `VITE_API_BASE_URL` to the deployed URL, rebuild (`npm run build && npx cap sync android`), and regenerate the APK.
