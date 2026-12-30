import { useState, type FormEvent } from 'react';
import { Check, Loader2, Plus, Sparkles, X, Link2, ArrowRight, Bookmark } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import { PlaceImage } from './PlaceImage';
import type { Place } from '../types';

interface InboxViewProps {
  places: Place[];
  isExtracting: boolean;
  extractProgress: number;
  extractError: string | null;
  onClearExtractError: () => void;
  onKeepInTracker: (id: string) => void;
  onDiscard: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onGoToTracker: () => void;
  onExtractWithAI: (payload: { url: string; text: string; platform: 'instagram' | 'tiktok' }) => Promise<boolean>;
  showComposer: boolean;
  onToggleComposer: (open: boolean) => void;
}

export function InboxView({
  places,
  isExtracting,
  extractProgress,
  extractError,
  onClearExtractError,
  onKeepInTracker,
  onDiscard,
  onOpenDetail,
  onGoToTracker,
  onExtractWithAI,
  showComposer,
  onToggleComposer,
}: InboxViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [platform, setPlatform] = useState<'instagram' | 'tiktok'>('instagram');
  const [exitingIds, setExitingIds] = useState<Record<string, 'keep' | 'discard'>>({});

  const inboxItems = places.filter((p) => p.status === 'inbox');
  const savedTrackerCount = places.filter((p) => p.status !== 'inbox').length;

  const handleKeep = (id: string) => {
    setExitingIds((prev) => ({ ...prev, [id]: 'keep' }));
    setTimeout(() => {
      onKeepInTracker(id);
      setExitingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 200);
  };

  const handleDiscard = (id: string) => {
    setExitingIds((prev) => ({ ...prev, [id]: 'discard' }));
    setTimeout(() => {
      onDiscard(id);
      setExitingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 200);
  };

  const handleSubmitAI = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onExtractWithAI({ url: urlInput, text: captionInput, platform });
    if (ok) {
      setUrlInput('');
      setCaptionInput('');
      onToggleComposer(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-alabaster">
      {/* Sticky Header */}
      <div className="px-5 lg:px-8 pt-5 pb-3.5 border-b border-bordercard bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-col gap-1.5">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center justify-between pb-1.5 border-b border-bordercard/70">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-terracotta text-white flex items-center justify-center font-serif font-bold text-sm shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
                R
              </div>
              <div className="leading-none">
                <span className="text-base font-serif font-bold text-ink tracking-tight block">
                  ReelSaver
                </span>
                <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-stone-400">
                  Reel-to-Plan Saver
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-0.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight">
                  Recent Saves
                </h1>
                <span
                  className={`px-2.5 py-0.5 text-[11px] font-mono font-semibold text-white rounded-full shadow-[2px_2px_0px_rgba(28,28,30,0.08)] tabular-nums whitespace-nowrap ${
                    inboxItems.length === 0 ? 'bg-stone-400' : 'bg-terracotta'
                  }`}
                >
                  {inboxItems.length} Pending
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5 font-sans">
                Share any Instagram Reel or TikTok to extract places automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClearExtractError();
                onToggleComposer(!showComposer);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-terracotta hover:bg-terracotta-dark text-white rounded-lg text-xs font-semibold shadow-[2px_2px_0px_rgba(28,28,30,0.08)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showComposer ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showComposer ? 'Close Extractor' : 'Paste Reel'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-4 lg:py-6 pb-28 lg:pb-10">
        <div className="max-w-6xl mx-auto space-y-4 lg:space-y-6">
          {/* AI Extraction Banner */}
          <div className="relative overflow-hidden bg-white border border-bordercard rounded-lg p-4 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
            {isExtracting && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-terracotta/5 to-transparent w-full animate-shimmer pointer-events-none" />
            )}
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full bg-terracotta-light text-terracotta flex items-center justify-center shrink-0 ${
                    isExtracting ? 'animate-pulse' : ''
                  }`}
                >
                  {isExtracting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-serif font-bold text-ink truncate">
                    {isExtracting
                      ? 'Analyzing Reel with Google AI...'
                      : 'Google AI Extraction Ready'}
                  </p>
                  <p className="text-[11px] text-stone-500 font-mono truncate">
                    {isExtracting
                      ? 'Extracting venue name, address, GPS, and category'
                      : 'Share directly from Instagram/TikTok or paste a link'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearExtractError();
                    onToggleComposer(!showComposer);
                  }}
                  className="sm:hidden px-3 py-1.5 min-h-[36px] bg-terracotta hover:bg-terracotta-dark text-white rounded text-[11px] font-mono font-bold shadow-[2px_2px_0px_rgba(28,28,30,0.08)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  {showComposer ? 'Close' : '+ Paste Reel'}
                </button>
              </div>
            </div>

            {isExtracting && (
              <div className="w-full bg-stone-100 h-1.5 rounded-full mt-3 overflow-hidden">
                <div
                  className="bg-terracotta h-full rounded-full transition-all duration-500"
                  style={{ width: `${extractProgress}%` }}
                />
              </div>
            )}

            {/* Expandable Live Gemini AI Reel Extractor */}
            {showComposer && (
              <form
                onSubmit={handleSubmitAI}
                className="mt-4 pt-4 border-t border-bordercard space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-semibold text-stone-500 uppercase tracking-wider">
                    Source:
                  </span>
                  <div className="inline-flex rounded-lg border border-bordercard p-0.5 bg-alabaster">
                    <button
                      type="button"
                      onClick={() => setPlatform('instagram')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        platform === 'instagram'
                          ? 'bg-white text-ink shadow-xs font-semibold'
                          : 'text-stone-500 hover:text-ink'
                      }`}
                    >
                      Instagram Reel
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlatform('tiktok')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        platform === 'tiktok'
                          ? 'bg-white text-ink shadow-xs font-semibold'
                          : 'text-stone-500 hover:text-ink'
                      }`}
                    >
                      TikTok
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  <div className="lg:col-span-4 relative">
                    <Link2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://instagram.com/reel/..."
                      className="w-full pl-8 pr-3 py-2 bg-alabaster border border-bordercard rounded-lg text-xs font-mono text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta"
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <input
                      type="text"
                      value={captionInput}
                      onChange={(e) => setCaptionInput(e.target.value)}
                      placeholder="Paste caption or place description..."
                      className="w-full px-3 py-2 bg-alabaster border border-bordercard rounded-lg text-xs font-sans text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <button
                      type="submit"
                      disabled={isExtracting || (!urlInput.trim() && !captionInput.trim())}
                      className="w-full h-full min-h-[38px] px-3 py-2 bg-terracotta hover:bg-terracotta-dark disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {isExtracting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Extracting</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Analyze</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {extractError && (
                  <div className="flex items-start justify-between gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700">
                    <span>{extractError}</span>
                    <button
                      type="button"
                      onClick={onClearExtractError}
                      className="text-red-500 hover:text-red-800 shrink-0 cursor-pointer"
                      aria-label="Dismiss error"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Pending Saves Grid */}
          {inboxItems.length === 0 ? (
            <div className="text-center py-14 px-6 border border-dashed border-bordercard rounded-lg bg-white shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
              <div className="w-12 h-12 rounded-full bg-terracotta-light text-terracotta mx-auto flex items-center justify-center mb-3 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
                {savedTrackerCount > 0 ? <Check className="w-6 h-6 text-sage-dark" /> : <Bookmark className="w-5 h-5" />}
              </div>
              <h2 className="font-serif font-bold text-ink text-lg">
                {savedTrackerCount > 0 ? 'All reel saves categorized' : 'No new saves. Go scroll.'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-[300px] mx-auto">
                {savedTrackerCount > 0
                  ? 'Every pending save is organized in your Tracker and ready for your trip.'
                  : 'Tap Share on any Instagram Reel or TikTok and choose ReelSaver — or paste a link manually.'}
              </p>
              <div className="flex items-center justify-center gap-2.5 mt-4 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onClearExtractError();
                    onToggleComposer(true);
                  }}
                  className="px-4 py-2 min-h-[40px] bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Paste Reel Manually</span>
                </button>
                {savedTrackerCount > 0 && (
                  <button
                    type="button"
                    onClick={onGoToTracker}
                    className="px-4 py-2 min-h-[40px] bg-white hover:bg-stone-50 border border-bordercard text-ink text-xs font-semibold rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Go to Tracker</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 lg:gap-4">
              {inboxItems.map((place) => {
                const meta = CATEGORY_META[place.category];
                const exitState = exitingIds[place.id];

                return (
                  <article
                    key={place.id}
                    className={`bg-white border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] transition-all duration-200 hover:border-stone-300 ${
                      exitState === 'keep'
                        ? 'translate-x-5 opacity-0'
                        : exitState === 'discard'
                          ? 'scale-95 opacity-0'
                          : 'opacity-100'
                    }`}
                  >
                    <div className="flex gap-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(place.id)}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden border border-bordercard shrink-0 bg-stone-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                      >
                        <PlaceImage
                          src={place.image}
                          alt={place.title}
                          category={place.category}
                          className="w-full h-full transition-transform duration-300 hover:scale-105"
                        />
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono text-stone-500 truncate">
                              {place.source}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-terracotta whitespace-nowrap shrink-0">
                              {meta.emoji} {meta.label}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenDetail(place.id)}
                            className="text-left block w-full mt-1 cursor-pointer group"
                          >
                            <h3 className="text-base font-serif font-bold text-ink truncate group-hover:text-terracotta transition-colors">
                              {place.title}
                            </h3>
                          </button>

                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            {place.address || place.city}
                          </p>
                        </div>

                        <div className="inline-flex rounded-lg border border-bordercard p-0.5 bg-alabaster shadow-[2px_2px_0px_rgba(28,28,30,0.08)] mt-3 self-start">
                          <button
                            type="button"
                            onClick={() => handleKeep(place.id)}
                            className="px-3 py-1.5 min-h-[32px] text-[11px] font-semibold bg-white text-ink hover:text-terracotta rounded-md shadow-xs transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>Keep in Tracker</span>
                            <Check className="w-3 h-3 text-sage-dark" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDiscard(place.id)}
                            className="px-3 py-1.5 min-h-[32px] text-[11px] font-medium text-stone-500 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Discard
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
