import {
  BadgeCheck,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Download,
  LogOut,
  Puzzle,
  Sparkles,
} from 'lucide-react';
import { FREE_MONTHLY_SAVES_LIMIT } from '../data/places';

interface ProfileViewProps {
  userName: string;
  userInitials: string;
  userEmail: string;
  totalCount: number;
  visitedCount: number;
  notificationsEnabled: boolean;
  onToggleNotifications: (enabled: boolean) => void;
  onOpenIntegrations: () => void;
  onExportCsv: () => void;
  onSignOut: () => void;
}

export function ProfileView({
  userName,
  userInitials,
  userEmail,
  totalCount,
  visitedCount,
  notificationsEnabled,
  onToggleNotifications,
  onOpenIntegrations,
  onExportCsv,
  onSignOut,
}: ProfileViewProps) {
  const usagePct = Math.min(100, Math.round((totalCount / FREE_MONTHLY_SAVES_LIMIT) * 100));

  return (
    <div className="flex flex-col h-full bg-alabaster">
      {/* Header */}
      <div className="px-5 lg:px-8 pt-5 pb-3.5 border-b border-bordercard bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto">
          <span className="text-[10px] font-mono font-bold tracking-[0.16em] text-stone-500 uppercase">
            Account
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight mt-0.5">
            Profile &amp; Settings
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-5 pb-28 lg:pb-10">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Left column: Identity + Stats Bento */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-bordercard rounded-lg p-5 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex items-center gap-4">
              <div className="w-16 h-16 rounded-full border-2 border-terracotta bg-terracotta text-white flex items-center justify-center font-serif text-xl font-bold shrink-0 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
                {userInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-lg font-serif font-bold text-ink truncate">{userName}</h2>
                  <BadgeCheck className="w-4 h-4 text-sage-dark shrink-0" />
                </div>
                <p className="text-xs text-stone-500 font-mono truncate">{userEmail}</p>
                <p className="text-[11px] text-stone-400 font-mono mt-1">Free Plan</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="bg-white border border-bordercard rounded-lg p-4 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <Bookmark className="w-5 h-5 text-terracotta" />
                  <span className="text-[10px] font-mono text-stone-400 uppercase">Total</span>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif font-bold text-ink tabular-nums">
                    {totalCount}
                  </div>
                  <p className="text-[11px] text-stone-500 font-mono mt-0.5">Places Saved</p>
                </div>
              </div>

              <div className="bg-white border border-bordercard rounded-lg p-4 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <CheckCircle2 className="w-5 h-5 text-sage-dark" />
                  <span className="text-[10px] font-mono text-stone-400 uppercase">Visited</span>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif font-bold text-sage-dark tabular-nums">
                    {visitedCount}
                  </div>
                  <p className="text-[11px] text-stone-500 font-mono mt-0.5">Places Explored</p>
                </div>
              </div>
            </div>

            {/* Free tier usage card */}
            <div className="bg-white border border-bordercard rounded-lg p-4 shadow-[2px_2px_0px_rgba(28,28,30,0.08)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Sparkles className="w-4 h-4 text-terracotta" />
                  <span>Free Tier Saves</span>
                </div>
                <span className="text-xs font-mono font-bold text-stone-600 tabular-nums">
                  {totalCount} / {FREE_MONTHLY_SAVES_LIMIT}
                </span>
              </div>
              <div className="w-full h-2 bg-stone-100 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="h-full bg-terracotta rounded-full transition-all duration-500"
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500 mt-2">
                Upgrade to Pro later for unlimited saves and collaborative group lists.
              </p>
            </div>
          </div>

          {/* Right column: Settings Inset Card + Sign Out */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-bordercard rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] overflow-hidden divide-y divide-bordercard">
              {/* Notifications */}
              <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Bell className="w-5 h-5 text-stone-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">Notification Preferences</p>
                    <p className="text-xs text-stone-500">
                      Trip reminders and nearby saved alerts
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationsEnabled}
                  aria-label="Toggle notifications"
                  onClick={() => onToggleNotifications(!notificationsEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    notificationsEnabled ? 'bg-sage' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Integrations */}
              <button
                type="button"
                onClick={onOpenIntegrations}
                className="w-full p-4 flex items-center justify-between gap-4 text-left hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Puzzle className="w-5 h-5 text-stone-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      Connected Sources (TikTok / Instagram)
                    </p>
                    <p className="text-xs text-stone-500">Android Share Sheet integration</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-sage-dark shrink-0">
                  Ready
                </span>
              </button>

              {/* Export */}
              <button
                type="button"
                onClick={onExportCsv}
                className="w-full p-4 flex items-center justify-between gap-4 text-left hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Download className="w-5 h-5 text-stone-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      Export Places Data (.CSV)
                    </p>
                    <p className="text-xs text-stone-500">
                      Download your saves for Google Maps, Notion, or spreadsheets
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
              </button>
            </div>

            {/* Sign Out */}
            <div className="bg-white border border-bordercard rounded-lg shadow-[2px_2px_0px_rgba(28,28,30,0.08)] overflow-hidden">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full p-4 text-left flex items-center justify-between hover:bg-red-50/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <LogOut className="w-5 h-5 text-red-500" />
                  <span className="text-sm font-semibold text-red-600">Sign Out</span>
                </div>
                <span className="text-[11px] font-mono text-stone-400">Exit Session</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
