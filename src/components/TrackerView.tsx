import { useState } from 'react';
import { Bell, BellOff, Check, ArrowRight } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import { PlaceImage } from './PlaceImage';
import type { Place, PlaceCategory, TrackerSubTab } from '../types';

interface TrackerViewProps {
  places: Place[];
  visitedCount: number;
  totalCount: number;
  onMarkVisited: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onGoToInbox: () => void;
}

const FILTER_OPTIONS: Array<{ key: 'all' | PlaceCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'Cafe', label: '☕️ Cafes' },
  { key: 'Food', label: '🍝 Food' },
  { key: 'Stay', label: '🏨 Stays' },
  { key: 'Shopping', label: '🛍️ Shopping' },
];

export function TrackerView({
  places,
  visitedCount,
  totalCount,
  onMarkVisited,
  onOpenDetail,
  onGoToInbox,
}: TrackerViewProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | PlaceCategory>('all');
  const [activeSubTab, setActiveSubTab] = useState<TrackerSubTab>('todo');
  const [checkingIds, setCheckingIds] = useState<Record<string, boolean>>({});

  const safeTotal = Math.max(1, totalCount);
  const progressPct = Math.min(100, Math.round((visitedCount / safeTotal) * 100));

  const filtered =
    activeCategory === 'all' ? places : places.filter((p) => p.category === activeCategory);

  const todoItems = filtered.filter((p) => p.status === 'todo');
  const reminderItems = filtered.filter((p) => p.hasReminder);
  const visitedItems = filtered.filter((p) => p.status === 'visited');

  const todoBadgeCount = todoItems.length;
  const remindersBadgeCount = reminderItems.length;
  const visitedBadgeCount = visitedItems.length;

  const handleCheckOff = (id: string) => {
    setCheckingIds((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      onMarkVisited(id);
      setCheckingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 340);
  };

  return (
    <div className="flex flex-col h-full bg-alabaster">
      {/* Sticky Header + Controls */}
      <div className="px-5 lg:px-8 pt-5 pb-0 border-b border-bordercard bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto">
          <span className="text-[10px] font-mono font-bold tracking-[0.16em] text-stone-500 uppercase">
            Journal Progress
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight mt-0.5">
            My Places
          </h1>

          {/* Global Progress Card */}
          <div className="mt-3 bg-alabaster border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-serif font-bold text-ink tabular-nums">
                {visitedCount} of {totalCount} places visited
              </span>
              <span className="text-xs font-mono font-bold text-sage-dark tabular-nums whitespace-nowrap">
                {progressPct}% Complete
              </span>
            </div>
            <div className="w-full h-2.5 bg-stone-200/70 rounded-full mt-2 overflow-hidden border border-bordercard/80">
              <div
                className="h-full bg-sage transition-all duration-500 rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3.5 pb-1">
            {FILTER_OPTIONS.map((opt) => {
              const active = activeCategory === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setActiveCategory(opt.key)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-full text-[11px] font-mono transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'font-bold bg-terracotta text-white shadow-[2px_2px_0px_rgba(28,28,30,0.08)]'
                      : 'font-medium bg-white border border-bordercard text-stone-600 hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Sub-Navigation Underline Tabs */}
          <div className="flex items-center gap-6 mt-2.5 text-xs font-medium text-stone-500">
            <button
              type="button"
              onClick={() => setActiveSubTab('todo')}
              className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === 'todo'
                  ? 'font-bold text-ink border-terracotta'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              <span>To-Do</span>
              <span className="text-[10px] font-mono bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded-full tabular-nums">
                {todoBadgeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('reminders')}
              className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === 'reminders'
                  ? 'font-bold text-ink border-terracotta'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              <span>Reminders</span>
              <span className="text-[10px] font-mono bg-goldenrod-light text-[#9A7410] px-1.5 py-0.5 rounded-full font-bold tabular-nums">
                {remindersBadgeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('visited')}
              className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === 'visited'
                  ? 'font-bold text-ink border-terracotta'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              <span>Visited</span>
              <span className="text-[10px] font-mono bg-sage-light text-sage-dark px-1.5 py-0.5 rounded-full font-bold tabular-nums">
                {visitedBadgeCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Views List */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-4 lg:py-6 pb-28 lg:pb-10">
        <div className="max-w-6xl mx-auto">
          {activeSubTab === 'todo' && (
            todoItems.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-bordercard rounded-lg bg-white">
                <p className="text-sm text-stone-500">No pending To-Do items in this category.</p>
                <button
                  type="button"
                  onClick={onGoToInbox}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs text-terracotta font-semibold hover:underline cursor-pointer"
                >
                  <span>Check AI Inbox for incoming saves</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {todoItems.map((place) => {
                  const meta = CATEGORY_META[place.category];
                  const isChecking = !!checkingIds[place.id];

                  return (
                    <div
                      key={place.id}
                      className="bg-white border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center justify-between gap-3 transition-all hover:border-stone-300"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleCheckOff(place.id)}
                          aria-label={`Mark ${place.title} visited`}
                          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-90 ${
                            isChecking
                              ? 'bg-sage border-sage text-white'
                              : 'border-stone-300 hover:border-sage text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenDetail(place.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer group"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-serif font-bold truncate transition-all ${
                                isChecking
                                  ? 'line-through text-stone-400'
                                  : 'text-ink group-hover:text-terracotta'
                              }`}
                            >
                              {place.title}
                            </span>
                            <span className="text-[10px] font-mono text-stone-500 whitespace-nowrap shrink-0">
                              · {meta.emoji} {meta.label}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 truncate mt-0.5">{place.address}</p>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenDetail(place.id)}
                        className="w-14 h-14 rounded-lg overflow-hidden border border-bordercard shrink-0 cursor-pointer"
                      >
                        <PlaceImage
                          src={place.image}
                          alt={place.title}
                          category={place.category}
                          className="w-full h-full"
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {activeSubTab === 'reminders' && (
            reminderItems.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-bordercard rounded-lg bg-white">
                <BellOff className="w-6 h-6 text-goldenrod mx-auto mb-2" />
                <p className="text-sm text-stone-500">No active reminders set in this category.</p>
                <p className="text-xs text-stone-400 mt-1">Open any place to schedule a visit reminder.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {reminderItems.map((place) => {
                  const meta = CATEGORY_META[place.category];
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => onOpenDetail(place.id)}
                      className="text-left w-full bg-white border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] cursor-pointer hover:border-goldenrod transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[#9A7410] text-xs font-bold font-mono">
                          <Bell className="w-3.5 h-3.5 text-goldenrod" />
                          <span>{place.reminderLabel || 'Going this Saturday'}</span>
                        </div>
                        <span className="text-[10px] font-mono text-[#9A7410] font-semibold">
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-bordercard shrink-0">
                          <PlaceImage
                            src={place.image}
                            alt={place.title}
                            category={place.category}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif font-bold text-base text-ink truncate">
                            {place.title}
                          </h3>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                            {place.notes}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          )}

          {activeSubTab === 'visited' && (
            visitedItems.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-bordercard rounded-lg bg-white">
                <p className="text-sm text-stone-500">
                  No places marked visited yet{activeCategory === 'all' ? '.' : ` in ${activeCategory}.`}
                </p>
                {activeCategory !== 'all' && visitedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs text-terracotta font-semibold hover:underline cursor-pointer"
                  >
                    <span>Show all {visitedCount} visited</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {visitedItems.map((place) => {
                  const meta = CATEGORY_META[place.category];
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => onOpenDetail(place.id)}
                      className="text-left w-full bg-white border border-bordercard rounded-lg p-3.5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] cursor-pointer hover:border-sage transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-sage-dark inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Visited</span>
                        </span>
                        <span className="text-[10px] font-mono text-stone-500 font-semibold">
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-bordercard shrink-0">
                          <PlaceImage
                            src={place.image}
                            alt={place.title}
                            category={place.category}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif font-bold text-base text-ink truncate">
                            {place.title}
                          </h3>
                          <p className="text-xs text-stone-500 truncate mt-0.5">{place.address}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
