import { useMemo, useState } from 'react';
import { Check, ExternalLink, MapPin, Search, X } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import { PlaceImage } from './PlaceImage';
import type { MapFilter, Place } from '../types';

interface MapViewProps {
  places: Place[];
  onOpenDetail: (id: string) => void;
}

const CANVAS_WIDTH = 1600;
const CANVAS_HEIGHT = 1200;

function getPinPosition(place: Place, index: number): { top: string; left: string } {
  // Deterministic spread across a spacious 1600x1200 pannable canvas so pins never crowd
  let hash = 0;
  const seed = `${place.id}-${place.title}-${index}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const top = 110 + (hash % (CANVAS_HEIGHT - 260));
  const left = 110 + ((hash >>> 8) % (CANVAS_WIDTH - 220));
  return { top: `${top}px`, left: `${left}px` };
}

function buildMapsUrl(place: Place): string {
  const gpsMatch = place.gps?.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (gpsMatch) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${gpsMatch[1]},${gpsMatch[2]}`
    )}`;
  }
  const query = [place.title, place.address, place.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || place.title)}`;
}

export function MapView({ places, onOpenDetail }: MapViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MapFilter>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visiblePlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      if (!p.onMap) return false;
      if (filter === 'todo' && p.status !== 'todo') return false;
      if (filter === 'visited' && p.status !== 'visited') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [places, filter, query]);

  const openInMaps = (place: Place) => {
    const url = buildMapsUrl(place);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filterButtons: Array<{ key: MapFilter; label: string }> = [
    { key: 'all', label: 'All Places' },
    { key: 'todo', label: 'To-Do Only' },
    { key: 'visited', label: 'Visited Only' },
  ];

  return (
    <div className="flex flex-col h-full bg-alabaster">
      {/* Top Search & Filter Bar */}
      <div className="px-4 lg:px-8 pt-4 pb-3 bg-white border-b border-bordercard z-20 shadow-[2px_2px_0px_rgba(28,28,30,0.06)]">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="relative flex items-center flex-1 lg:max-w-lg">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved places & tags..."
              className="w-full pl-9 pr-20 py-2 bg-alabaster border border-bordercard rounded-lg text-xs sm:text-sm font-sans placeholder-stone-400 focus:outline-none focus:border-terracotta"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 text-stone-400 hover:text-ink cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="absolute right-3 text-[10px] font-mono text-stone-400 uppercase pointer-events-none">
                {visiblePlaces.length} pins
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-medium overflow-x-auto no-scrollbar">
            {filterButtons.map((btn) => {
              const active = filter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFilter(btn.key)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-terracotta text-white font-semibold shadow-[2px_2px_0px_rgba(28,28,30,0.08)]'
                      : 'bg-alabaster border border-bordercard text-stone-600 hover:text-ink'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
        {/* Scrollable / Pannable Map Canvas (swipe up, down, left, right freely) */}
        <div className="relative flex-1 overflow-auto min-h-[380px] bg-[#F4F4EE] touch-pan-x touch-pan-y">
          <div
            className="relative map-grid"
            style={{ width: `${CANVAS_WIDTH}px`, height: `${CANVAS_HEIGHT}px` }}
          >
            {/* Subtle Architectural Roads */}
            <div className="absolute inset-0 pointer-events-none opacity-45">
              <svg
                className="w-full h-full"
                viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
                preserveAspectRatio="none"
              >
                <path
                  d="M-40,260 Q420,440 860,210 T1660,360"
                  fill="none"
                  stroke="#D3D3C8"
                  strokeLinecap="round"
                  strokeWidth="22"
                />
                <path
                  d="M280,-40 Q360,480 680,760 T880,1260"
                  fill="none"
                  stroke="#E0E0D8"
                  strokeWidth="16"
                />
                <path
                  d="M-40,860 Q520,690 1040,940 T1660,720"
                  fill="none"
                  stroke="#E0E0D8"
                  strokeWidth="14"
                />
                <path
                  d="M1120,-40 Q1080,440 1280,820 T1240,1260"
                  fill="none"
                  stroke="#E0E0D8"
                  strokeWidth="12"
                />
              </svg>
            </div>

            {/* Interactive Reel-Thumbnail Location Pins (tap to open in Google Maps!) */}
            {visiblePlaces.map((place, index) => {
              const isHovered = hoveredId === place.id;
              const pos = getPinPosition(place, index);
              let ringColor = 'border-terracotta bg-terracotta';
              let tipColor = 'bg-terracotta';
              if (place.status === 'visited') {
                ringColor = 'border-sage bg-sage';
                tipColor = 'bg-sage';
              } else if (place.hasReminder) {
                ringColor = 'border-goldenrod bg-goldenrod';
                tipColor = 'bg-goldenrod';
              }

              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => openInMaps(place)}
                  onMouseEnter={() => setHoveredId(place.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  title={`Open ${place.title} in Google Maps`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group focus-visible:outline-none ${
                    isHovered ? 'z-30' : 'z-10'
                  }`}
                  style={{ top: pos.top, left: pos.left }}
                >
                  <div className="relative flex flex-col items-center">
                    <div
                      className={`relative w-14 h-14 rounded-full p-0.5 border-[3px] ${ringColor} shadow-[3px_3px_0px_rgba(28,28,30,0.16)] transform transition-transform overflow-hidden ${
                        isHovered ? 'scale-115' : 'group-hover:scale-110 group-active:scale-95'
                      }`}
                    >
                      {place.image ? (
                        <PlaceImage
                          src={place.image}
                          alt={place.title}
                          category={place.category}
                          className="w-full h-full rounded-full"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full flex items-center justify-center text-white">
                          {place.status === 'visited' ? (
                            <Check className="w-5 h-5 stroke-[3]" />
                          ) : (
                            <MapPin className="w-5 h-5 stroke-[2.5]" />
                          )}
                        </div>
                      )}
                      {place.status === 'visited' && place.image && (
                        <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-sage text-white border border-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div
                      className={`w-3 h-3 ${tipColor} rotate-45 -mt-1.5 border-r border-b border-white`}
                    />
                  </div>
                  <div className="mt-1 bg-white px-2.5 py-0.5 rounded-md border border-bordercard shadow-[2px_2px_0px_rgba(28,28,30,0.08)] whitespace-nowrap flex items-center gap-1">
                    <p className="text-[11px] font-serif font-bold text-ink max-w-[140px] truncate">
                      {place.title}
                    </p>
                    <ExternalLink className="w-2.5 h-2.5 text-terracotta shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>

          {visiblePlaces.length === 0 && (
            <div className="fixed lg:absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
              <div className="bg-white border border-bordercard rounded-lg px-5 py-4 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] text-center">
                <MapPin className="w-5 h-5 text-terracotta mx-auto mb-1" />
                <p className="font-serif font-bold text-sm text-ink">No matching pins</p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Share a reel with a location to drop your first pin.
                </p>
              </div>
            </div>
          )}

          {/* Subtle centered pan hint chip */}
          {visiblePlaces.length > 0 && (
            <div className="fixed lg:absolute bottom-24 lg:bottom-4 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-3 py-1 bg-white/92 backdrop-blur-xs border border-bordercard rounded-full text-[10px] font-mono text-stone-500 shadow-xs pointer-events-none whitespace-nowrap">
              <span>Swipe map to explore · Tap pin for Maps</span>
            </div>
          )}
        </div>

        {/* Desktop Synced Place Rail */}
        <aside className="hidden lg:flex lg:flex-col w-[360px] xl:w-[400px] border-l border-bordercard bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-bordercard flex items-center justify-between">
            <h2 className="font-serif font-bold text-base text-ink">Mapped Places</h2>
            <span className="text-[11px] font-mono text-stone-500 tabular-nums">
              {visiblePlaces.length} shown
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {visiblePlaces.map((place) => {
              const meta = CATEGORY_META[place.category];
              const isHovered = hoveredId === place.id;
              return (
                <div
                  key={place.id}
                  onMouseEnter={() => setHoveredId(place.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`w-full text-left flex gap-3 p-2.5 rounded-lg border transition-all shadow-[2px_2px_0px_rgba(28,28,30,0.06)] ${
                    isHovered
                      ? 'border-terracotta bg-terracotta-light/30'
                      : 'border-bordercard bg-alabaster/40 hover:border-stone-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetail(place.id)}
                    className="w-20 h-16 rounded-md overflow-hidden border border-bordercard shrink-0 cursor-pointer"
                  >
                    <PlaceImage
                      src={place.image}
                      alt={place.title}
                      category={place.category}
                      className="w-full h-full"
                    />
                  </button>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-stone-500">
                          {meta.emoji} {meta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => openInMaps(place)}
                          className="text-[10px] font-mono font-bold text-terracotta hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Maps</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(place.id)}
                        className="font-serif font-bold text-sm text-ink truncate mt-0.5 block w-full text-left hover:text-terracotta cursor-pointer"
                      >
                        {place.title}
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-500 truncate">
                      {place.city} · {place.distance}
                    </p>
                  </div>
                </div>
              );
            })}
            {visiblePlaces.length === 0 && (
              <p className="text-xs text-stone-500 text-center py-8">
                No places match this filter or search query.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
