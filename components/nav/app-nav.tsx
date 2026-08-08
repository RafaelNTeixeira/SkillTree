'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, LayoutGrid, BarChart3 } from 'lucide-react';

interface AppNavProps {
  /** Where "Back" goes if there's no browser history to pop (e.g. on refresh, or arriving via a direct link). */
  backFallbackHref?: string;
}

/**
 * A small, consistent nav strip meant to be dropped at the top of every
 * authenticated page. `router.back()` covers the common "just take me to
 * where I was" case; the explicit Quests/Stats links cover navigating
 * somewhere specific without relying on browser history at all.
 */
export function AppNav({ backFallbackHref = '/quests' }: AppNavProps) {
  const router = useRouter();

  function handleBack() {
    // `window.history.length <= 2` roughly means "this tab has no real
    // history to pop" (1 = fresh tab, 2 = one entry deep e.g. just landed
    // here from a link) — fall back to a known-good page instead of
    // popping out of the app entirely or landing on a blank state.
    if (typeof window !== 'undefined' && window.history.length > 2) {
      router.back();
    } else {
      router.push(backFallbackHref);
    }
  }

  return (
    <nav className="flex items-center gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2">
      <button
        onClick={handleBack}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="mx-1 h-4 w-px bg-slate-800" />

      <Link
        href="/quests"
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
      >
        <LayoutGrid className="h-4 w-4" />
        Quests
      </Link>

      <Link
        href="/stats"
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
      >
        <BarChart3 className="h-4 w-4" />
        Character Stats
      </Link>
    </nav>
  );
}
