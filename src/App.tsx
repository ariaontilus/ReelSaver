import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckSquare, Inbox, Map as MapIcon, Plus, User } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { InboxView } from './components/InboxView';
import { MapView } from './components/MapView';
import {
  IntegrationsModal,
  NativeReelModal,
  ReminderModal,
  ToastBanner,
} from './components/Modals';
import { PlaceDetailSheet } from './components/PlaceDetailSheet';
import { ProfileView } from './components/ProfileView';
import { TrackerView } from './components/TrackerView';
import { CATEGORY_META } from './data/places';
import { extractReelWithAI, parseSharedText } from './lib/extractor';
import {
  deletePlaceById,
  fetchPlaces,
  insertPlace,
  updatePlaceFields,
} from './lib/placesService';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  AppState,
  MainTab,
  Place,
  SharedIntentPayload,
  ToastItem,
} from './types';

declare global {
  interface Window {
    __REELSAVER_SHARED_INTENT__?: SharedIntentPayload;
  }
}

const STORAGE_KEY = 'reelsaver_fresh_v1';

function createFreshState(): AppState {
  return {
    isAuthenticated: false,
    userId: '',
    userEmail: '',
    userName: '',
    userInitials: '',
    places: [],
    notificationsEnabled: true,
  };
}

function loadLocalState(): AppState {
  if (isSupabaseConfigured) return createFreshState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.places)) return createFreshState();
    return {
      isAuthenticated: Boolean(parsed.isAuthenticated),
      userId: typeof parsed.userId === 'string' ? parsed.userId : '',
      userEmail: typeof parsed.userEmail === 'string' ? parsed.userEmail : '',
      userName: typeof parsed.userName === 'string' ? parsed.userName : '',
      userInitials: typeof parsed.userInitials === 'string' ? parsed.userInitials : '',
      places: parsed.places,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean' ? parsed.notificationsEnabled : true,
    };
  } catch {
    return createFreshState();
  }
}

function deriveProfile(fullName: string, email: string): { name: string; initials: string } {
  const source = fullName.trim() || (email.split('@')[0] ?? 'User');
  const parts = source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2);
  const name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') || 'User';
  const initials = parts.map((p) => p.charAt(0).toUpperCase()).join('') || 'RS';
  return { name, initials };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [activeTab, setActiveTab] = useState<MainTab>('inbox');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [reminderPlaceId, setReminderPlaceId] = useState<string | null>(null);
  const [reelPlace, setReelPlace] = useState<Place | null>(null);
  const [showIntegrations, setShowIntegrations] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const pendingShareRef = useRef<SharedIntentPayload | null>(null);

  // Persist to localStorage only when running without Supabase
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const copyText = useCallback(
    async (text: string, successMessage: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMessage, 'info');
      } catch {
        showToast(successMessage, 'info');
      }
    },
    [showToast]
  );

  // Supabase Auth session sync
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let mounted = true;

    const loadUserSession = async (userId: string, email: string, metaName?: string) => {
      const profile = deriveProfile(metaName ?? '', email);
      try {
        const places = await fetchPlaces(userId);
        if (!mounted) return;
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          userId,
          userEmail: email,
          userName: profile.name,
          userInitials: profile.initials,
          places,
        }));
      } catch (err) {
        if (!mounted) return;
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          userId,
          userEmail: email,
          userName: profile.name,
          userInitials: profile.initials,
          places: [],
        }));
        showToast(
          err instanceof Error ? err.message : 'Could not load saved places.',
          'error'
        );
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        const fullName =
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : '';
        void loadUserSession(session.user.id, session.user.email ?? '', fullName).finally(() => {
          if (mounted) setAuthReady(true);
        });
      } else {
        setAuthReady(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const fullName =
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : '';
        void loadUserSession(session.user.id, session.user.email ?? '', fullName);
      } else {
        setState(createFreshState());
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [showToast]);

  const handleExtractWithAI = useCallback(
    async (payload: {
      url: string;
      text: string;
      platform: 'instagram' | 'tiktok';
    }): Promise<boolean> => {
      setIsExtracting(true);
      setExtractError(null);
      setExtractProgress(65);

      try {
        const extracted = await extractReelWithAI(payload);
        setExtractProgress(90);

        const meta = CATEGORY_META[extracted.category] ?? CATEGORY_META.Cafe;
        const draftPlace: Omit<Place, 'id'> = {
          title: extracted.title,
          category: extracted.category in CATEGORY_META ? extracted.category : 'Cafe',
          city: extracted.city,
          address: extracted.address,
          image: extracted.image || meta.fallbackImage,
          distance: extracted.distance,
          source: extracted.source,
          creatorHandle: extracted.creatorHandle,
          reelCaption: payload.text || extracted.notes,
          reelUrl: extracted.reelUrl || payload.url,
          gps: extracted.gps,
          confidence: extracted.confidence,
          notes: extracted.notes,
          status: 'inbox',
          hasReminder: false,
          reminderLabel: '',
          onMap: true,
          rating: extracted.rating,
          mapCoords: extracted.mapCoords,
        };

        let saved: Place;
        try {
          saved = await insertPlace(state.userId || 'local', draftPlace);
        } catch (dbErr) {
          const dbMsg =
            dbErr instanceof Error
              ? dbErr.message
              : typeof dbErr === 'object' && dbErr !== null && 'message' in dbErr
                ? String((dbErr as { message: unknown }).message)
                : 'Database save failed';
          throw new Error(`Supabase save error: ${dbMsg}`);
        }

        setState((prev) => ({
          ...prev,
          places: [saved, ...prev.places],
        }));
        setExtractProgress(100);
        setActiveTab('inbox');
        showToast(`Saved & Extracted: ${saved.title}`, 'success');
        window.setTimeout(() => setExtractProgress(0), 700);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Could not read link. Paste caption manually.';
        setExtractError(msg);
        setExtractProgress(0);
        setShowComposer(true);
        showToast(msg, 'error');
        return false;
      } finally {
        setIsExtracting(false);
      }
    },
    [showToast, state.userId]
  );

  // Listen for native Android Share Sheet intents (from Instagram / TikTok)
  useEffect(() => {
    const processSharePayload = (payload: SharedIntentPayload) => {
      if (!payload?.text?.trim()) return;
      if (!state.isAuthenticated) {
        pendingShareRef.current = payload;
        showToast('Sign in to save the shared reel!', 'info');
        return;
      }
      const parsed = parseSharedText(payload.text);
      setActiveTab('inbox');
      showToast('Reel received! Extracting place...', 'info');
      void handleExtractWithAI({
        url: parsed.url,
        text: parsed.caption || payload.subject || payload.text,
        platform: parsed.platform,
      });
    };

    // Check if Android launched the app with a pending share payload
    if (window.__REELSAVER_SHARED_INTENT__) {
      const initial = window.__REELSAVER_SHARED_INTENT__;
      delete window.__REELSAVER_SHARED_INTENT__;
      processSharePayload(initial);
    } else if (state.isAuthenticated && pendingShareRef.current) {
      const pending = pendingShareRef.current;
      pendingShareRef.current = null;
      processSharePayload(pending);
    }

    const onShareEvent = (event: Event) => {
      const customEvent = event as CustomEvent<SharedIntentPayload>;
      if (customEvent.detail) {
        processSharePayload(customEvent.detail);
      }
    };

    window.addEventListener('reelsaver:share', onShareEvent);
    return () => {
      window.removeEventListener('reelsaver:share', onShareEvent);
    };
  }, [state.isAuthenticated, handleExtractWithAI, showToast]);

  const handleSignIn = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setActiveTab('inbox');
      showToast('Signed in to ReelSaver', 'success');
      return;
    }

    // Local mode (when Supabase keys are not yet configured)
    const profile = deriveProfile('', email);
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      userId: 'local-user',
      userEmail: email,
      userName: profile.name,
      userInitials: profile.initials,
    }));
    setActiveTab('inbox');
    showToast(`Signed in as ${profile.name}`, 'success');
  };

  const handleSignUp = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<string | null> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;
      if (!data.session) {
        return 'Account created! Check your email to confirm, then sign in.';
      }
      setActiveTab('inbox');
      showToast('Welcome to ReelSaver!', 'success');
      return null;
    }

    const profile = deriveProfile(fullName, email);
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      userId: 'local-user',
      userEmail: email,
      userName: profile.name,
      userInitials: profile.initials,
    }));
    setActiveTab('inbox');
    showToast(`Welcome, ${profile.name}!`, 'success');
    return null;
  };

  const handleSignOut = async () => {
    setSelectedPlaceId(null);
    setReminderPlaceId(null);
    setReelPlace(null);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      setState(createFreshState());
    }
    showToast('Signed out of ReelSaver', 'info');
  };

  const reportDbError = useCallback(
    (err: unknown, action: string) => {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Database sync failed';
      showToast(`${action}: ${msg}`, 'error');
    },
    [showToast]
  );

  const handleKeepInTracker = (id: string) => {
    const target = state.places.find((p) => p.id === id);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === id ? { ...p, status: 'todo' } : p)),
    }));
    void updatePlaceFields(id, { status: 'todo' }).catch((err) =>
      reportDbError(err, 'Could not update status')
    );
    const meta = CATEGORY_META[target.category];
    showToast(`Added to Tracker under ${meta.emoji} ${meta.label}`, 'success');
  };

  const handleDiscard = (id: string) => {
    setState((prev) => ({
      ...prev,
      places: prev.places.filter((p) => p.id !== id),
    }));
    if (selectedPlaceId === id) setSelectedPlaceId(null);
    void deletePlaceById(id).catch((err) => reportDbError(err, 'Could not delete'));
    showToast('Discarded save', 'info');
  };

  const handleMarkVisited = (id: string) => {
    const target = state.places.find((p) => p.id === id);
    if (!target || target.status === 'visited') return;
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === id ? { ...p, status: 'visited' } : p)),
    }));
    void updatePlaceFields(id, { status: 'visited' }).catch((err) =>
      reportDbError(err, 'Could not mark visited')
    );
    showToast(`Checked Off: ${target.title}`, 'success');
  };

  const handleToggleVisited = (id: string) => {
    const target = state.places.find((p) => p.id === id);
    if (!target) return;
    const nextStatus = target.status === 'visited' ? 'todo' : 'visited';
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)),
    }));
    void updatePlaceFields(id, { status: nextStatus }).catch((err) =>
      reportDbError(err, 'Could not update status')
    );
    showToast(
      nextStatus === 'todo' ? 'Moved back to To-Do' : `Marked Visited: ${target.title}`,
      nextStatus === 'todo' ? 'info' : 'success'
    );
  };

  const handleToggleMap = (id: string) => {
    const target = state.places.find((p) => p.id === id);
    if (!target) return;
    const nextOnMap = !target.onMap;
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === id ? { ...p, onMap: nextOnMap } : p)),
    }));
    void updatePlaceFields(id, { on_map: nextOnMap }).catch((err) =>
      reportDbError(err, 'Could not update map flag')
    );
    showToast(nextOnMap ? 'Added to Map' : 'Removed from Map', 'info');
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === id ? { ...p, notes } : p)),
    }));
    void updatePlaceFields(id, { notes }).catch((err) =>
      reportDbError(err, 'Could not save notes')
    );
  };

  const handleConfirmReminder = (label: string) => {
    if (!reminderPlaceId) return;
    const id = reminderPlaceId;
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) =>
        p.id === id ? { ...p, hasReminder: true, reminderLabel: label } : p
      ),
    }));
    void updatePlaceFields(id, { has_reminder: true, reminder_label: label }).catch((err) =>
      reportDbError(err, 'Could not save reminder')
    );
    setReminderPlaceId(null);
    showToast(`Reminder saved: ${label}`, 'success');
  };

  const handleClearReminder = () => {
    if (!reminderPlaceId) return;
    const id = reminderPlaceId;
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) =>
        p.id === id ? { ...p, hasReminder: false, reminderLabel: '' } : p
      ),
    }));
    void updatePlaceFields(id, { has_reminder: false, reminder_label: '' }).catch((err) =>
      reportDbError(err, 'Could not clear reminder')
    );
    setReminderPlaceId(null);
    showToast('Reminder removed', 'info');
  };

  const handleSendToReelSaver = (place: Place) => {
    setReelPlace(null);
    setSelectedPlaceId(null);
    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === place.id ? { ...p, status: 'inbox' } : p)),
    }));
    void updatePlaceFields(place.id, { status: 'inbox' }).catch(() => {});
    setActiveTab('inbox');
    showToast(`Moved ${place.title} back to Inbox`, 'success');
  };

  const handleExportCsv = () => {
    const headers = ['Title', 'Category', 'Status', 'City', 'Address', 'GPS', 'Reminder', 'Notes', 'Source URL'];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = state.places.map((p) =>
      [
        p.title,
        p.category,
        p.status,
        p.city,
        p.address,
        p.gps,
        p.hasReminder ? p.reminderLabel : '',
        p.notes,
        p.reelUrl,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reelsaver-places.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported places to reelsaver-places.csv', 'success');
  };

  if (!authReady) {
    return (
      <div className="min-h-[100dvh] w-full bg-alabaster flex items-center justify-center">
        <div className="w-12 h-12 rounded-lg bg-terracotta text-white flex items-center justify-center font-serif font-bold text-2xl shadow-[3px_3px_0px_rgba(28,28,30,0.12)] animate-pulse">
          R
        </div>
      </div>
    );
  }

  if (!state.isAuthenticated) {
    return (
      <>
        <ToastBanner toast={toast} />
        <AuthView onSignIn={handleSignIn} onSignUp={handleSignUp} />
      </>
    );
  }

  // Real derived counts (zero fake numbers)
  const totalCount = state.places.length;
  const visitedCount = state.places.filter((p) => p.status === 'visited').length;
  const inboxCount = state.places.filter((p) => p.status === 'inbox').length;
  const todoCount = state.places.filter((p) => p.status === 'todo').length;
  const selectedPlace = selectedPlaceId
    ? state.places.find((p) => p.id === selectedPlaceId) ?? null
    : null;
  const reminderPlace = reminderPlaceId
    ? state.places.find((p) => p.id === reminderPlaceId) ?? null
    : null;

  const navItems: Array<{ id: MainTab; label: string; icon: typeof Inbox }> = [
    { id: 'inbox', label: 'Inbox', icon: Inbox },
    { id: 'tracker', label: 'Tracker', icon: CheckSquare },
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-alabaster text-ink overflow-hidden">
      <ToastBanner toast={toast} />

      {/* Desktop Top Bar */}
      <header className="hidden lg:flex items-center justify-between gap-8 px-8 h-16 bg-white border-b border-bordercard shrink-0 z-30">
        <button
          type="button"
          onClick={() => setActiveTab('inbox')}
          className="text-xl font-serif font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          ReelSaver
        </button>

        <nav className="flex items-center gap-7 text-sm font-medium text-stone-600">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSelectedPlaceId(null);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-ink font-semibold border-b-2 border-terracotta'
                    : 'hover:text-ink border-b-2 border-transparent'
                }`}
              >
                {item.label}
                {item.id === 'inbox' && inboxCount > 0 && (
                  <span className="ml-1.5 text-[10px] font-mono font-bold text-terracotta tabular-nums">
                    {inboxCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            setActiveTab('inbox');
            setShowComposer(true);
            setSelectedPlaceId(null);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-terracotta hover:bg-terracotta-dark rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Paste Reel</span>
        </button>
      </header>

      {/* Main Active Screen */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {activeTab === 'inbox' && (
          <InboxView
            places={state.places}
            isExtracting={isExtracting}
            extractProgress={extractProgress}
            extractError={extractError}
            onClearExtractError={() => setExtractError(null)}
            onKeepInTracker={handleKeepInTracker}
            onDiscard={handleDiscard}
            onOpenDetail={(id) => setSelectedPlaceId(id)}
            onGoToTracker={() => setActiveTab('tracker')}
            onExtractWithAI={handleExtractWithAI}
            showComposer={showComposer}
            onToggleComposer={setShowComposer}
          />
        )}

        {activeTab === 'tracker' && (
          <TrackerView
            places={state.places}
            visitedCount={visitedCount}
            totalCount={totalCount}
            onMarkVisited={handleMarkVisited}
            onOpenDetail={(id) => setSelectedPlaceId(id)}
            onGoToInbox={() => setActiveTab('inbox')}
          />
        )}

        {activeTab === 'map' && (
          <MapView places={state.places} onOpenDetail={(id) => setSelectedPlaceId(id)} />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            userName={state.userName}
            userInitials={state.userInitials}
            userEmail={state.userEmail}
            totalCount={totalCount}
            visitedCount={visitedCount}
            notificationsEnabled={state.notificationsEnabled}
            onToggleNotifications={(enabled) => {
              setState((prev) => ({ ...prev, notificationsEnabled: enabled }));
              showToast(enabled ? 'Notifications Enabled' : 'Notifications Muted', 'info');
            }}
            onOpenIntegrations={() => setShowIntegrations(true)}
            onExportCsv={handleExportCsv}
            onSignOut={() => void handleSignOut()}
          />
        )}
      </main>

      {/* Mobile Floating Tactile Dock */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white border border-bordercard shadow-[3px_3px_0px_rgba(28,28,30,0.12),0_8px_24px_rgba(0,0,0,0.06)] rounded-full px-2 py-1.5 flex items-center gap-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setSelectedPlaceId(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-terracotta text-white shadow-[2px_2px_0px_rgba(28,28,30,0.08)]'
                  : 'text-ink hover:text-terracotta'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
              {item.id === 'inbox' && inboxCount > 0 && (
                <span
                  className={`ml-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                    active ? 'bg-white text-terracotta' : 'bg-terracotta text-white'
                  }`}
                >
                  {inboxCount}
                </span>
              )}
              {item.id === 'tracker' && todoCount > 0 && !active && (
                <span className="text-[9px] font-mono font-bold text-sage-dark tabular-nums">
                  {todoCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Place Detail Sheet / Desktop Drawer */}
      <PlaceDetailSheet
        place={selectedPlace}
        onClose={() => setSelectedPlaceId(null)}
        onToggleMap={handleToggleMap}
        onOpenReminder={(id) => setReminderPlaceId(id)}
        onToggleVisited={handleToggleVisited}
        onUpdateNotes={handleUpdateNotes}
        onCopyGps={(gps) => copyText(gps, 'GPS coordinates copied')}
        onOpenOriginalReel={(place) => setReelPlace(place)}
        onSharePlace={(place) =>
          copyText(
            `${place.title} (${place.city}) — ${place.address}\n${place.notes}`,
            'Place details copied to clipboard'
          )
        }
      />

      {/* Reminder Half-Sheet Modal */}
      <ReminderModal
        open={!!reminderPlace}
        place={reminderPlace}
        onClose={() => setReminderPlaceId(null)}
        onConfirm={handleConfirmReminder}
        onClear={handleClearReminder}
      />

      {/* Reel Share Preview Modal */}
      <NativeReelModal
        place={reelPlace}
        onClose={() => setReelPlace(null)}
        onSendToReelSaver={handleSendToReelSaver}
        onCopyUrl={(url) => copyText(url, 'Reel URL copied to clipboard')}
      />

      {/* Connected Sources Modal */}
      <IntegrationsModal
        open={showIntegrations}
        onClose={() => setShowIntegrations(false)}
        onOpenExtractor={() => {
          setActiveTab('inbox');
          setShowComposer(true);
        }}
      />
    </div>
  );
}
