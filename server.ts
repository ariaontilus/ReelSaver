import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Google AI Studio key to .env to enable live AI extraction.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

const VALID_CATEGORIES = ['Cafe', 'Food', 'Stay', 'Shopping'] as const;

interface FetchedReelMeta {
  title: string;
  description: string;
  author: string;
  thumbnail: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function extractMetaTag(html: string, propName: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${propName}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const altRegex = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${propName}["']`,
    'i'
  );
  const match = html.match(regex) || html.match(altRegex);
  return match?.[1] ? decodeHtmlEntities(match[1].trim()) : '';
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchReelMetadata(sourceUrl: string, platform: 'Instagram Reel' | 'TikTok'): Promise<FetchedReelMeta> {
  const empty: FetchedReelMeta = { title: '', description: '', author: '', thumbnail: '' };
  if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) return empty;

  try {
    // 1. TikTok official free oEmbed endpoint (returns real caption, author, and thumbnail!)
    if (platform === 'TikTok' || sourceUrl.toLowerCase().includes('tiktok.com')) {
      const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(sourceUrl)}`;
      const res = await fetchWithTimeout(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        if (data.title || data.thumbnail_url) {
          return {
            title: data.title ?? '',
            description: data.title ?? '',
            author: data.author_name ? `@${data.author_name.replace(/^@/, '')}` : '',
            thumbnail: data.thumbnail_url ?? '',
          };
        }
      }
    }

    // 2. OpenGraph meta tags fallback (works for Instagram public previews, Google Maps links, blogs, etc.)
    const res = await fetchWithTimeout(sourceUrl, {
      headers: {
        'User-Agent':
          'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return empty;
    const html = await res.text();
    return {
      title: extractMetaTag(html, 'og:title'),
      description: extractMetaTag(html, 'og:description') || extractMetaTag(html, 'description'),
      author: extractMetaTag(html, 'twitter:creator'),
      thumbnail: extractMetaTag(html, 'og:image'),
    };
  } catch {
    return empty;
  }
}

interface InlineImagePart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

async function fetchImageAsInlineData(imageUrl: string): Promise<InlineImagePart | null> {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return null;
  try {
    const res = await fetchWithTimeout(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'image/*',
      },
    });
    if (!res.ok) return null;

    const rawContentType = res.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
    if (!rawContentType.startsWith('image/')) return null;

    const buffer = Buffer.from(await res.arrayBuffer());
    // Skip empty or oversized images (> 5 MB)
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) return null;

    return {
      inlineData: {
        mimeType: rawContentType,
        data: buffer.toString('base64'),
      },
    };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Allow requests from Capacitor Android WebView and local dev origins
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      model: DEFAULT_MODEL,
    });
  });

  app.post('/api/extract-reel', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const sourceUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      const platform: 'Instagram Reel' | 'TikTok' =
        req.body?.platform === 'tiktok' || sourceUrl.toLowerCase().includes('tiktok.com')
          ? 'TikTok'
          : 'Instagram Reel';

      if (!rawText && !sourceUrl) {
        res.status(400).json({ error: 'Paste a reel caption, place description, or URL to extract.' });
        return;
      }

      if (rawText.length > 4000 || sourceUrl.length > 1000) {
        res.status(400).json({ error: 'Input is too long. Please shorten it and try again.' });
        return;
      }

      // Fetch real caption/title/thumbnail automatically from TikTok oEmbed or OpenGraph tags
      const fetched = sourceUrl
        ? await fetchReelMetadata(sourceUrl, platform)
        : { title: '', description: '', author: '', thumbnail: '' };
      const combinedText = [rawText, fetched.title, fetched.description].filter(Boolean).join('\n').trim();

      // Download thumbnail/post image for Gemini Vision (reads text overlays, signs, menus, etc.)
      const imagePart = fetched.thumbnail ? await fetchImageAsInlineData(fetched.thumbnail) : null;

      // If we got ZERO text AND ZERO image besides a bare URL, save it honestly without hallucinating!
      if (!combinedText && !imagePart) {
        res.json({
          place: {
            title: `Saved ${platform}`,
            category: 'Cafe',
            city: 'Tap to edit',
            address: sourceUrl,
            image: fetched.thumbnail,
            distance: 'Pending caption',
            gps: '',
            confidence: '—',
            creatorHandle: fetched.author,
            notes: `Saved directly from ${platform}. Instagram/TikTok hid the caption and image from automated preview — tap to add the place name or notes.`,
            rating: '',
            source: `Saved from ${platform}`,
            reelUrl: sourceUrl,
            mapCoords: { top: '45%', left: '50%' },
          },
        });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        `Extract the primary travel place featured in this saved ${platform}.`,
        sourceUrl ? `URL: ${sourceUrl}` : '',
        fetched.author ? `Creator: ${fetched.author}` : '',
        combinedText
          ? `Caption / Metadata:\n${combinedText}`
          : 'Caption / Metadata: (none provided — carefully analyze the attached image for text overlays, storefront signs, menus, dish names, addresses, or location tags).',
        imagePart
          ? 'An image preview from the post/reel is attached. Read any text visible inside the image and combine it with the caption to identify the exact place.'
          : '',
        '',
        'Return ONLY a valid JSON object matching this exact schema (no markdown code fences):',
        JSON.stringify(
          {
            title: 'Venue or place name',
            category: 'Cafe | Food | Stay | Shopping',
            city: 'City name',
            address: 'Full street or neighborhood address (or empty string if unknown)',
            district: 'Short neighborhood or district label',
            gps: 'latitude, longitude (or empty string if unknown)',
            confidence: '95%',
            creatorHandle: '@handle',
            notes: 'Concise 1-2 sentence archival curator note highlighting what to order, see, or when to visit.',
            rating: '4.8',
            mapTopPct: 45,
            mapLeftPct: 50,
          },
          null,
          2
        ),
      ]
        .filter(Boolean)
        .join('\n');

      const contents = imagePart ? [imagePart, { text: prompt }] : prompt;

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents,
        config: {
          systemInstruction:
            'You are ReelSaver, an archival travel journal extraction assistant. Given a saved social media reel/post caption, metadata, and/or attached image, extract the single primary real-world venue or destination. Carefully read any text overlays, storefront signage, menus, or location stickers in the image when present. Never invent a random unrelated place. Pick the closest category from: Cafe, Food, Stay, Shopping. Output valid JSON only.',
          responseMimeType: 'application/json',
        },
      });

      const rawOutput = response.text?.trim() ?? '';
      if (!rawOutput) {
        res.status(502).json({ error: 'The extraction service returned an empty response. Please try again.' });
        return;
      }

      const cleanedJson = rawOutput
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      const parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
      const rawCategory = String(parsed.category ?? 'Cafe');
      const normalizedCategory = VALID_CATEGORIES.includes(
        rawCategory as (typeof VALID_CATEGORIES)[number]
      )
        ? (rawCategory as (typeof VALID_CATEGORIES)[number])
        : 'Cafe';

      const clamp = (val: unknown, min: number, max: number, fallback: number) => {
        const n = typeof val === 'number' ? val : Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
      };

      res.json({
        place: {
          title: String(parsed.title || fetched.title || `Saved ${platform}`).slice(0, 120),
          category: normalizedCategory,
          city: String(parsed.city || 'Unknown City').slice(0, 60),
          address: String(parsed.address || '').slice(0, 200),
          image: fetched.thumbnail || '',
          distance: String(parsed.district || 'Central').slice(0, 60),
          gps: String(parsed.gps || '').slice(0, 40),
          confidence: String(parsed.confidence || '90%').slice(0, 10),
          creatorHandle: String(parsed.creatorHandle || fetched.author || '').slice(0, 50),
          notes: String(parsed.notes || combinedText).slice(0, 600),
          rating: String(parsed.rating || '').slice(0, 10),
          source: `Saved from ${platform}`,
          reelUrl: sourceUrl,
          mapCoords: {
            top: `${clamp(parsed.mapTopPct, 18, 76, 45)}%`,
            left: `${clamp(parsed.mapLeftPct, 16, 84, 50)}%`,
          },
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to extract place details from this reel.';
      const status = message.includes('GEMINI_API_KEY')
        ? 503
        : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReelSaver server listening on http://localhost:${PORT} (model: ${DEFAULT_MODEL})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReelSaver server:', err);
  process.exit(1);
});
