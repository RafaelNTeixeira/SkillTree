'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Swords } from 'lucide-react';

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') ?? '/quests';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsPending(true);
    setErrorMessage(null);
    setConfirmationSent(false);

    if (mode === 'sign-in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setErrorMessage(error.message);
        setIsPending(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
      return;
    }

    // Sign-up: if the project has "Confirm email" enabled (the default),
    // signUp() succeeds but returns no session — the account isn't usable
    // yet until the user clicks the link in their inbox. Redirecting in
    // that case just bounces them straight back to /login via middleware,
    // which is what produced the "stuck on Please wait" symptom. Detect
    // that case and tell the user explicitly instead.
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setErrorMessage(error.message);
      setIsPending(false);
      return;
    }

    if (!data.session) {
      setConfirmationSent(true);
      setIsPending(false);
      return;
    }

    // Email confirmation is disabled on this project — session exists immediately.
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8">
        <div className="mb-6 flex items-center gap-2">
          <Swords className="h-6 w-6 text-amber-400" />
          <h1 className="text-lg font-bold text-slate-100">Skill Tree</h1>
        </div>

        <div className="mb-6 flex rounded-lg bg-slate-800 p-1 text-sm">
          <button
            type="button"
            onClick={() => {
              setMode('sign-in');
              setConfirmationSent(false);
              setErrorMessage(null);
            }}
            className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
              mode === 'sign-in' ? 'bg-slate-700 text-slate-100' : 'text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sign-up');
              setConfirmationSent(false);
              setErrorMessage(null);
            }}
            className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
              mode === 'sign-up' ? 'bg-slate-700 text-slate-100' : 'text-slate-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        {confirmationSent ? (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-100">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-emerald-200/80">
              We sent a confirmation link to <span className="font-medium">{email}</span>.
              Click it to activate your account, then sign in here.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-400"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-400"
                placeholder="••••••••"
              />
            </div>

            {errorMessage && <p className="text-xs text-red-400">{errorMessage}</p>}

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? 'Please wait…' : mode === 'sign-in' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
