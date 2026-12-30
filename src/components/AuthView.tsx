import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface AuthViewProps {
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (fullName: string, email: string, password: string) => Promise<string | null>;
}

export function AuthView({ onSignIn, onSignUp }: AuthViewProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await onSignIn(trimmedEmail, password);
      } else {
        const message = await onSignUp(fullName.trim(), trimmedEmail, password);
        if (message) {
          setInfoMessage(message);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-alabaster flex flex-col justify-between px-6 py-10">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center gap-8">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-lg bg-terracotta text-white flex items-center justify-center font-serif font-bold text-3xl shadow-[3px_3px_0px_rgba(28,28,30,0.12)] mb-4">
            R
          </div>
          <span className="text-[11px] font-mono tracking-[0.18em] text-stone-500 uppercase font-semibold">
            Reel-to-Plan Saver
          </span>
          <h1 className="text-4xl font-serif font-bold text-ink tracking-tight mt-1">
            ReelSaver
          </h1>
          <p className="text-sm text-stone-600 mt-2 max-w-[300px] font-sans leading-relaxed">
            Share any Instagram Reel or TikTok. AI extracts the place, pins it on your map, and builds your plan.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-bordercard rounded-lg p-6 shadow-[2px_2px_0px_rgba(28,28,30,0.08)] space-y-4"
        >
          <div className="flex items-center border-b border-bordercard pb-3">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfoMessage(null);
              }}
              className={`flex-1 pb-1 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                mode === 'signin' ? 'text-terracotta' : 'text-stone-400 hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <div className="w-px h-4 bg-bordercard" />
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfoMessage(null);
              }}
              className={`flex-1 pb-1 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                mode === 'signup' ? 'text-terracotta' : 'text-stone-400 hover:text-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name-input"
                className="block text-[10px] font-mono uppercase tracking-wider text-stone-500 font-semibold mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-name-input"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2.5 text-sm bg-alabaster border border-bordercard rounded-lg font-sans text-ink focus:outline-none focus:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/20"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email-input"
              className="block text-[10px] font-mono uppercase tracking-wider text-stone-500 font-semibold mb-1.5"
            >
              Email Address
            </label>
            <input
              id="auth-email-input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 text-sm bg-alabaster border border-bordercard rounded-lg font-sans text-ink focus:outline-none focus:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/20"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password-input"
              className="block text-[10px] font-mono uppercase tracking-wider text-stone-500 font-semibold mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password-input"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2.5 text-sm bg-alabaster border border-bordercard rounded-lg font-sans text-ink focus:outline-none focus:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/20"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="bg-sage-light border border-sage/40 rounded-lg px-3 py-2.5 text-xs text-sage-dark font-medium">
              {infoMessage}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] py-2.5 bg-terracotta hover:bg-terracotta-dark disabled:opacity-60 text-white rounded-lg font-semibold text-sm shadow-[2px_2px_0px_rgba(28,28,30,0.08)] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mode === 'signin' ? 'Signing in...' : 'Creating account...'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'signin' ? 'Sign In' : 'Create Free Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <p className="text-center text-[11px] font-mono text-stone-400">
          {isSupabaseConfigured
            ? 'Secured with Supabase Auth & private Row-Level Security'
            : 'Local mode active — add Supabase keys in .env for cloud sync'}
        </p>
      </div>
    </div>
  );
}
