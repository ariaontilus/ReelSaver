# ReelSaver — Fast Launch Setup Guide (Android + Supabase + Google AI)

Your project is cleaned to a **fresh Play Store state** (zero demo data, starts on Sign In / Sign Up, real counts, real Android Share Sheet handler in `android/`).

---

## 1. Create `.env` (Takes 1 minute)

Copy `.env.example` to `.env` in the project root:

```env
GEMINI_API_KEY="YOUR_GOOGLE_AI_STUDIO_KEY"
GEMINI_MODEL="gemini-3.5-flash-lite"

VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"

# For Android Emulator talking to your PC server:
VITE_API_BASE_URL="http://10.0.2.2:3000"
# For a REAL Android phone on the same Wi-Fi, replace 10.0.2.2 with your PC IP (run `ipconfig`):
# VITE_API_BASE_URL="http://192.168.1.XX:3000"
```

- **Google AI Studio key:** https://aistudio.google.com/apikey
- **Supabase keys:** Supabase Dashboard → **Project Settings** → **API** → copy **Project URL** and **`anon` public key**

---

## 2. Create the Supabase Database (Takes 2 minutes)

1. Go to https://supabase.com → **New Project** (free tier).
2. Open **SQL Editor** → **New query**.
3. Copy and paste everything from [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - Creates `places`, `lists`, and `list_items` tables.
   - Enables **Row Level Security (RLS)** so every user's saves are private by default.
4. For faster testing during your demo: go to **Authentication → Providers → Email** and optionally turn OFF **"Confirm email"** so new sign-ups log in immediately.

---

## 3. Run the Backend Extraction Server (Keep this terminal open)

```bash
npm run dev
```

Health check in browser: `http://localhost:3000/api/health`
Should show: `{"ok":true,"geminiConfigured":true,"model":"gemini-2.5-flash"}`

---

## 4. Build & Open in Android Studio (Takes 3 minutes)

After updating `.env` (especially `VITE_SUPABASE_*` and `VITE_API_BASE_URL`):

```bash
npm run build
npx cap sync android
npx cap open android
```

In Android Studio:
1. Wait for Gradle Sync to finish.
2. Select your emulator or plugged-in Android phone.
3. Click **Run ▶**.

---

## 5. How the Instagram / TikTok Share Sheet Works

`android/app/src/main/AndroidManifest.xml` already registers ReelSaver as a share target (`android.intent.action.SEND`, `text/plain`).
`MainActivity.java` catches the shared URL + caption (cold launch OR while running) and sends it directly to the React app via `reelsaver:share`.

1. Sign in to ReelSaver once on your phone/emulator.
2. Open **Instagram** or **TikTok** → tap **Share** on any reel → tap **ReelSaver** (right next to WhatsApp & Messenger).
3. ReelSaver automatically calls `/api/extract-reel` (Gemini AI), extracts the place name, category, address, GPS, and notes, and saves it to your **Inbox** + **Supabase**!

### Quick Emulator Test (No Instagram login needed)

```bash
adb shell am start -a android.intent.action.SEND -t text/plain \
  --es android.intent.extra.TEXT "Hidden matcha cafe Niko Neko in Chinatown KL https://instagram.com/reel/test123" \
  com.reelsaver.app/.MainActivity
```
