import type { PlaceCategory } from '../types';

export interface ExtractPayload {
  url: string;
  text: string;
  platform: 'instagram' | 'tiktok';
}

export interface ExtractedPlaceData {
  title: string;
  category: PlaceCategory;
  city: string;
  address: string;
  image?: string;
  distance: string;
  gps: string;
  confidence: string;
  creatorHandle: string;
  notes: string;
  rating: string;
  source: string;
  reelUrl: string;
  mapCoords: { top: string; left: string };
}

function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';
  return configured.replace(/\/+$/, '');
}

export function detectPlatformFromText(text: string): 'instagram' | 'tiktok' {
  const lower = text.toLowerCase();
  if (lower.includes('tiktok.com') || lower.includes('vm.tiktok')) {
    return 'tiktok';
  }
  return 'instagram';
}

export function parseSharedText(rawText: string): { url: string; caption: string; platform: 'instagram' | 'tiktok' } {
  const urlMatch = rawText.match(/https?:\/\/[^\s]+/i);
  const url = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : '';
  const caption = urlMatch ? rawText.replace(urlMatch[0], '').trim() : rawText.trim();
  const platform = detectPlatformFromText(rawText);
  return { url, caption, platform };
}

export async function extractReelWithAI(payload: ExtractPayload): Promise<ExtractedPlaceData> {
  const endpoint = `${getApiBaseUrl()}/api/extract-reel`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    place?: ExtractedPlaceData;
  };

  if (!res.ok || !data.place) {
    throw new Error(
      data.error ||
        'Could not extract place details. Make sure your backend server is running and GEMINI_API_KEY is configured.'
    );
  }

  return data.place;
}
