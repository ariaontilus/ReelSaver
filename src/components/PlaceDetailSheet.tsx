import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MoreHorizontal,
  Share2,
} from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import { PlaceImage } from './PlaceImage';
import type { Place } from '../types';

interface PlaceDetailSheetProps {
  place: Place | null;
  onClose: () => void;
  onToggleMap: (id: string) => void;
  onOpenReminder: (id: string) => void;
  onToggleVisited: (id: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onCopyGps: (gps: string) => void;
  onOpenOriginalReel: (place: Place) => void;
  onSharePlace: (place: Place) => void;
}

export function PlaceDetailSheet({
  place,
  onClose,
  onToggleMap,
  onOpenReminder,
  onToggleVisited,
  onUpdateNotes,
  onCopyGps,
  onOpenOriginalReel,
  onSharePlace,
}: PlaceDetailSheetProps) {
  if (!place) return null;

  const meta = CATEGORY_META[place.category];
  const isVisited = place.status === 'visited';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop scrim on desktop */}
      <div
        className="hidden lg:block fixed inset-0 bg-ink/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet container: full screen on mobile, right archival drawer on desktop */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={place.title}
        className="relative z-10 w-full lg:max-w-[520px] h-full bg-alabaster flex flex-col border-l border-bordercard shadow-2xl overflow-hidden"
      >
        {/* Header Bar */}
        <div
          className={`px-4 py-3.5 border-b border-bordercard flex items-center justify-between sticky top-0 z-20 transition-colors ${
            isVisited ? 'bg-sage-light' : 'bg-white'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 text-ink hover:text-terracotta active:scale-95 transition-all min-h-[38px] pr-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-xs font-semibold">Back</span>
          </button>

          <h2 className="font-serif font-bold text-base text-ink truncate max-w-[230px] text-center">
            {place.title}
          </h2>

          <button
            type="button"
            onClick={() => onSharePlace(place)}
            aria-label="Share place"
            className="w-9 h-9 rounded-full flex items-center justify-center text-stone-600 hover:text-ink hover:bg-alabaster cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 lg:px-5 py-4 space-y-4 pb-10">
          {/* 4:3 Hero Photo */}
          <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden border border-bordercard bg-stone-100 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
            <PlaceImage
              src={place.image}
              alt={place.title}
              category={place.category}
              className="w-full h-full"
            />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
              <span className="px-2 py-0.5 bg-white/95 border border-bordercard rounded-md text-[10px] font-mono font-bold text-ink shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
                {meta.emoji} {meta.label}
              </span>
              <span className="px-2 py-0.5 bg-black/75 rounded-md text-[10px] font-mono text-white">
                {place.city} · {place.distance}
              </span>
            </div>
          </div>

          {/* Actionable Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => onToggleMap(place.id)}
              className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                place.onMap
                  ? 'bg-terracotta-light border-terracotta/40 text-terracotta'
                  : 'bg-white border-bordercard text-stone-700 hover:border-ink'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{place.onMap ? 'On Map' : 'Add to Map'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenReminder(place.id)}
              className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                place.hasReminder
                  ? 'bg-goldenrod-light border-goldenrod/60 text-[#9A7410]'
                  : 'bg-white border-bordercard text-stone-700 hover:border-goldenrod'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-goldenrod" />
              <span>{place.hasReminder ? 'Reminder Set' : 'Set Reminder'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleVisited(place.id)}
              className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                isVisited
                  ? 'bg-sage-light border-sage/60 text-sage-dark'
                  : 'bg-white border-bordercard text-stone-700 hover:border-sage'
              }`}
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${isVisited ? 'text-sage-dark' : 'text-sage'}`} />
              <span>{isVisited ? 'Visited' : 'Mark Visited'}</span>
            </button>
          </div>

          {/* AI Metadata Block */}
          <div className="bg-white border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-mono font-bold text-stone-400 tracking-wider">
                  Extracted Coordinates &amp; Area
                </p>
                <p className="text-xs sm:text-sm font-medium text-ink mt-0.5">{place.address}</p>
                <p className="text-[11px] font-mono text-stone-400 mt-0.5 tabular-nums">
                  {place.gps}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopyGps(place.gps)}
                className="inline-flex items-center gap-1 text-[11px] text-terracotta font-mono font-bold hover:underline shrink-0 cursor-pointer min-h-[32px]"
              >
                <Copy className="w-3 h-3" />
                <span>Copy GPS</span>
              </button>
            </div>
            <div className="pt-2.5 border-t border-bordercard/80 flex items-center justify-between gap-2 text-xs text-stone-600">
              <span>
                Category:{' '}
                <strong className="text-ink font-semibold">
                  {meta.emoji} {meta.label}
                </strong>{' '}
                · Confidence {place.confidence}
              </span>
              <span className="text-sage-dark font-mono text-[10px] font-bold whitespace-nowrap">
                Auto-Classified
              </span>
            </div>
            {place.hasReminder && place.reminderLabel && (
              <div className="pt-2 border-t border-bordercard/80 flex items-center justify-between text-xs text-[#9A7410] font-mono">
                <span>Reminder: {place.reminderLabel}</span>
                <button
                  type="button"
                  onClick={() => onOpenReminder(place.id)}
                  className="underline font-semibold cursor-pointer"
                >
                  Change
                </button>
              </div>
            )}
          </div>

          {/* Ruled Archival Notepad */}
          <div>
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <label
                htmlFor="detail-notes-area"
                className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-500"
              >
                Curator Journal &amp; Transcript
              </label>
              <span className="text-[10px] font-mono text-stone-400">Saved automatically</span>
            </div>
            <div className="border border-bordercard rounded-lg p-3 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] bg-white">
              <textarea
                id="detail-notes-area"
                rows={5}
                value={place.notes}
                onChange={(e) => onUpdateNotes(place.id, e.target.value)}
                placeholder="Add taste impressions, table reservation, or order details..."
                className="w-full ruled-paper text-xs sm:text-sm text-ink font-sans focus:outline-none resize-none border-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenOriginalReel(place)}
              className="w-full min-h-[44px] py-3 bg-terracotta hover:bg-terracotta-dark text-white rounded-lg font-semibold text-xs sm:text-sm shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center justify-center gap-2 transition-all active:translate-y-0.5 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Original Reel</span>
            </button>
            <button
              type="button"
              onClick={() => onSharePlace(place)}
              className="w-full min-h-[44px] py-2.5 bg-white border border-bordercard text-ink rounded-lg font-semibold text-xs sm:text-sm shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Place Journal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
