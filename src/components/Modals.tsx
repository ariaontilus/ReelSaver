import { useState } from 'react';
import { Calendar, Check, Copy, Link2, MessageCircle, Smartphone, X } from 'lucide-react';
import { REMINDER_OPTIONS } from '../data/places';
import { PlaceImage } from './PlaceImage';
import type { Place, ToastItem } from '../types';

interface ReminderModalProps {
  open: boolean;
  place: Place | null;
  onClose: () => void;
  onConfirm: (label: string) => void;
  onClear: () => void;
}

export function ReminderModal({ open, place, onClose, onConfirm, onClear }: ReminderModalProps) {
  const [selectedId, setSelectedId] = useState<string>(REMINDER_OPTIONS[0].id);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('11:00');
  const [customNote, setCustomNote] = useState('');

  if (!open || !place) return null;

  const isCustom = selectedId === 'custom';
  const selected = REMINDER_OPTIONS.find((o) => o.id === selectedId) ?? REMINDER_OPTIONS[0];

  const formatCustomLabel = () => {
    const trimmedNote = customNote.trim();
    const parts: string[] = [];

    if (customDate) {
      const parsed = new Date(`${customDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        parts.push(
          parsed.toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })
        );
      } else {
        parts.push(customDate);
      }
    }

    if (customTime) {
      const [hStr, mStr] = customTime.split(':');
      const h = Number(hStr);
      const m = Number(mStr);
      if (Number.isFinite(h) && Number.isFinite(m)) {
        const period = h >= 12 ? 'PM' : 'AM';
        const hour12 = h % 12 || 12;
        parts.push(`${hour12}:${String(m).padStart(2, '0')} ${period}`);
      } else {
        parts.push(customTime);
      }
    }

    const schedule = parts.join(', ');
    if (trimmedNote && schedule) return `${trimmedNote} · ${schedule}`;
    if (trimmedNote) return trimmedNote;
    return schedule;
  };

  const canConfirm = !isCustom || Boolean(customDate || customTime || customNote.trim());

  const handleConfirm = () => {
    if (!canConfirm) return;
    const label = isCustom ? formatCustomLabel() : selected.fullLabel;
    if (label) {
      onConfirm(label);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[1px] flex flex-col justify-end lg:justify-center lg:items-center p-0 lg:p-4">
      <div className="bg-white border-t lg:border border-bordercard rounded-t-2xl lg:rounded-xl p-5 shadow-2xl space-y-4 w-full lg:max-w-md">
        <div className="flex items-center justify-between pb-2.5 border-b border-bordercard">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-goldenrod" />
            <h4 className="font-serif font-bold text-lg text-ink">Set Visit Reminder</h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder modal"
            className="w-8 h-8 rounded-full bg-alabaster text-stone-500 border border-bordercard flex items-center justify-center hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-stone-600">
          Choose a preset or pick your own date and time for{' '}
          <strong className="text-ink">{place.title}</strong>:
        </p>

        {/* Quick presets */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {REMINDER_OPTIONS.map((opt) => {
            const active = selectedId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedId(opt.id)}
                className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                  active
                    ? 'border-goldenrod bg-goldenrod-light'
                    : 'border-bordercard bg-alabaster hover:border-goldenrod'
                }`}
              >
                <div className="font-bold text-ink">{opt.label}</div>
                <div className="text-[11px] text-stone-500 font-mono mt-0.5">{opt.time}</div>
              </button>
            );
          })}
        </div>

        {/* Custom date, time & note */}
        <div
          className={`rounded-lg border p-3.5 space-y-3 transition-all ${
            isCustom ? 'border-goldenrod bg-goldenrod-light/40' : 'border-bordercard bg-alabaster'
          }`}
          onClick={() => setSelectedId('custom')}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600">
              Custom Date &amp; Time
            </span>
            {isCustom && (
              <span className="text-[10px] font-mono font-bold text-[#9A7410]">Selected</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="reminder-custom-date"
                className="block text-[10px] font-mono text-stone-500 mb-1"
              >
                Date
              </label>
              <input
                id="reminder-custom-date"
                type="date"
                value={customDate}
                onFocus={() => setSelectedId('custom')}
                onChange={(e) => {
                  setSelectedId('custom');
                  setCustomDate(e.target.value);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-bordercard rounded-lg text-ink focus:outline-none focus:border-goldenrod"
              />
            </div>

            <div>
              <label
                htmlFor="reminder-custom-time"
                className="block text-[10px] font-mono text-stone-500 mb-1"
              >
                Time
              </label>
              <input
                id="reminder-custom-time"
                type="time"
                value={customTime}
                onFocus={() => setSelectedId('custom')}
                onChange={(e) => {
                  setSelectedId('custom');
                  setCustomTime(e.target.value);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-bordercard rounded-lg text-ink focus:outline-none focus:border-goldenrod"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reminder-custom-note"
              className="block text-[10px] font-mono text-stone-500 mb-1"
            >
              Note (optional)
            </label>
            <input
              id="reminder-custom-note"
              type="text"
              value={customNote}
              onFocus={() => setSelectedId('custom')}
              onChange={(e) => {
                setSelectedId('custom');
                setCustomNote(e.target.value);
              }}
              placeholder="e.g. Brunch with Sarah, Birthday dinner"
              className="w-full px-2.5 py-2 text-xs font-sans bg-white border border-bordercard rounded-lg text-ink placeholder-stone-400 focus:outline-none focus:border-goldenrod"
            />
          </div>
        </div>

        <div className="pt-1 flex flex-col gap-2">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="w-full min-h-[44px] py-2.5 bg-goldenrod hover:bg-[#C39218] disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] cursor-pointer transition-colors"
          >
            Confirm Reminder
          </button>
          {place.hasReminder && (
            <button
              type="button"
              onClick={onClear}
              className="w-full min-h-[38px] py-2 text-xs font-medium text-stone-500 hover:text-red-600 cursor-pointer"
            >
              Remove Existing Reminder
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface NativeReelModalProps {
  place: Place | null;
  onClose: () => void;
  onSendToReelSaver: (place: Place) => void;
  onCopyUrl: (url: string) => void;
}

export function NativeReelModal({
  place,
  onClose,
  onSendToReelSaver,
  onCopyUrl,
}: NativeReelModalProps) {
  if (!place) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-0 lg:p-6">
      <div className="relative w-full h-full lg:max-w-[400px] lg:h-[780px] lg:max-h-[92vh] bg-stone-900 text-white lg:rounded-[28px] overflow-hidden flex flex-col justify-end shadow-2xl border-0 lg:border lg:border-stone-700">
        <PlaceImage
          src={place.image}
          alt={place.title}
          category={place.category}
          className="absolute inset-0 w-full h-full opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/20" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reel preview"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Reel Overlay Caption */}
        <div className="relative z-10 px-5 space-y-2.5 mb-60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full border border-white/40 overflow-hidden shrink-0">
              <PlaceImage
                src={place.image}
                alt={place.creatorHandle}
                category={place.category}
                className="w-full h-full"
              />
            </div>
            <span className="text-xs font-semibold">{place.creatorHandle}</span>
            <span className="text-[10px] uppercase tracking-wider font-bold border border-white/60 px-2 py-0.5 rounded-full">
              {place.city}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-100 leading-relaxed font-sans line-clamp-3">
            {place.reelCaption}
          </p>
        </div>

        {/* Share Sheet */}
        <div className="absolute inset-x-0 bottom-0 z-20 bg-[#1C1C1E] border-t border-stone-800 rounded-t-[26px] p-5 pb-8 shadow-2xl">
          <div className="w-9 h-1 bg-stone-600 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-stone-700 shrink-0">
                <PlaceImage
                  src={place.image}
                  alt={place.title}
                  category={place.category}
                  className="w-full h-full"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{place.source}</p>
                <p className="text-[10px] text-stone-400 font-mono truncate">{place.reelUrl}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-stone-800 text-stone-300 flex items-center justify-center text-xs shrink-0 cursor-pointer hover:bg-stone-700"
              aria-label="Close share sheet"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[10px] uppercase font-mono tracking-wider text-stone-400 font-semibold mb-3">
            Send to ReelSaver
          </p>
          <div className="grid grid-cols-4 gap-2 text-center">
            <button
              type="button"
              onClick={() => onSendToReelSaver(place)}
              className="flex flex-col items-center p-2 rounded-xl bg-stone-800 hover:bg-stone-700 transition-colors border border-terracotta/50 cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-terracotta text-white flex items-center justify-center font-serif text-xl font-bold shadow-md">
                R
              </div>
              <span className="text-[10px] font-semibold text-white mt-1.5">ReelSaver</span>
              <span className="text-[9px] text-terracotta font-medium">Extract</span>
            </button>

            <div className="flex flex-col items-center p-2 opacity-45">
              <div className="w-11 h-11 rounded-xl bg-stone-700 text-white flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <span className="text-[10px] text-stone-300 mt-1.5">Messages</span>
            </div>

            <div className="flex flex-col items-center p-2 opacity-45">
              <div className="w-11 h-11 rounded-xl bg-stone-700 text-white flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="text-[10px] text-stone-300 mt-1.5">WhatsApp</span>
            </div>

            <button
              type="button"
              onClick={() => onCopyUrl(place.reelUrl)}
              className="flex flex-col items-center p-2 rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-stone-700 text-white flex items-center justify-center">
                <Copy className="w-5 h-5" />
              </div>
              <span className="text-[10px] text-stone-200 mt-1.5">Copy Link</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface IntegrationsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenExtractor: () => void;
}

export function IntegrationsModal({ open, onClose, onOpenExtractor }: IntegrationsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white border border-bordercard rounded-xl p-5 shadow-2xl w-full max-w-md space-y-4">
        <div className="flex items-center justify-between border-b border-bordercard pb-3">
          <h4 className="font-serif font-bold text-lg text-ink">Connected Sources</h4>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-alabaster border border-bordercard flex items-center justify-center text-stone-500 hover:text-ink cursor-pointer"
            aria-label="Close integrations"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="p-3 rounded-lg border border-bordercard bg-alabaster flex items-center justify-between">
            <div>
              <p className="font-semibold text-ink">Instagram Reels Share Sheet</p>
              <p className="text-xs text-stone-500">Paste URLs or captions directly into Inbox</p>
            </div>
            <span className="text-xs font-mono font-bold text-sage-dark">Ready</span>
          </div>
          <div className="p-3 rounded-lg border border-bordercard bg-alabaster flex items-center justify-between">
            <div>
              <p className="font-semibold text-ink">TikTok Saved Videos</p>
              <p className="text-xs text-stone-500">Manual caption &amp; link extraction enabled</p>
            </div>
            <span className="text-xs font-mono font-bold text-sage-dark">Ready</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenExtractor();
          }}
          className="w-full min-h-[44px] py-2.5 bg-terracotta hover:bg-terracotta-dark text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
          <span>Extract a Reel Now</span>
        </button>
      </div>
    </div>
  );
}

export function ToastBanner({ toast }: { toast: ToastItem | null }) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-4 right-4 lg:left-auto lg:right-6 lg:w-88 z-[80] pointer-events-none"
    >
      <div className="bg-white border border-bordercard rounded-lg p-3 shadow-[3px_3px_0px_rgba(28,28,30,0.12)] flex items-center gap-3">
        <div
          className={`w-8 h-8 rounded-lg text-white flex items-center justify-center font-serif text-sm font-bold shadow-[2px_2px_0px_rgba(28,28,30,0.08)] shrink-0 ${
            isSuccess ? 'bg-sage' : isError ? 'bg-red-600' : 'bg-terracotta'
          }`}
        >
          {isSuccess ? <Check className="w-4 h-4" /> : isError ? '!' : 'R'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-semibold">
            ReelSaver Journal
          </p>
          <p className="text-xs font-serif font-bold text-ink truncate">{toast.message}</p>
        </div>
      </div>
    </div>
  );
}
