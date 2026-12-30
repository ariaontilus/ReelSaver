import { supabase, isSupabaseConfigured } from './supabase';
import type { Place, PlaceCategory, PlaceStatus } from '../types';

interface PlaceRow {
  id: string;
  user_id: string;
  title: string;
  category: PlaceCategory;
  city: string;
  address: string;
  image: string;
  distance: string;
  source: string;
  creator_handle: string;
  reel_caption: string;
  reel_url: string;
  gps: string;
  confidence: string;
  notes: string;
  status: PlaceStatus;
  has_reminder: boolean;
  reminder_label: string;
  on_map: boolean;
  rating: string;
  map_top_pct: string;
  map_left_pct: string;
}

function rowToPlace(row: PlaceRow): Place {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    city: row.city,
    address: row.address,
    image: row.image,
    distance: row.distance,
    source: row.source,
    creatorHandle: row.creator_handle,
    reelCaption: row.reel_caption,
    reelUrl: row.reel_url,
    gps: row.gps,
    confidence: row.confidence,
    notes: row.notes,
    status: row.status,
    hasReminder: row.has_reminder,
    reminderLabel: row.reminder_label,
    onMap: row.on_map,
    rating: row.rating,
    mapCoords: {
      top: row.map_top_pct || '45%',
      left: row.map_left_pct || '50%',
    },
  };
}

function placeToRow(place: Omit<Place, 'id'>, userId: string): Omit<PlaceRow, 'id'> {
  return {
    user_id: userId,
    title: place.title,
    category: place.category,
    city: place.city,
    address: place.address,
    image: place.image,
    distance: place.distance,
    source: place.source,
    creator_handle: place.creatorHandle,
    reel_caption: place.reelCaption,
    reel_url: place.reelUrl,
    gps: place.gps,
    confidence: place.confidence,
    notes: place.notes,
    status: place.status,
    has_reminder: place.hasReminder,
    reminder_label: place.reminderLabel,
    on_map: place.onMap,
    rating: place.rating,
    map_top_pct: place.mapCoords.top,
    map_left_pct: place.mapCoords.left,
  };
}

export async function fetchPlaces(userId: string): Promise<Place[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('places')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data as PlaceRow[] | null) ?? []).map(rowToPlace);
}

export async function insertPlace(userId: string, place: Omit<Place, 'id'>): Promise<Place> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ...place,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
  }
  const { data, error } = await supabase
    .from('places')
    .insert(placeToRow(place, userId))
    .select('*')
    .single();
  if (error) throw error;
  return rowToPlace(data as PlaceRow);
}

export async function updatePlaceFields(
  id: string,
  updates: Partial<{
    status: PlaceStatus;
    has_reminder: boolean;
    reminder_label: string;
    on_map: boolean;
    notes: string;
    category: PlaceCategory;
  }>
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from('places').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deletePlaceById(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from('places').delete().eq('id', id);
  if (error) throw error;
}
