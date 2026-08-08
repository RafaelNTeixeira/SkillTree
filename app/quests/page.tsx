import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listQuestTemplateSummaries } from '@/lib/quest-templates';
import { StartQuestButton } from '@/components/skill-tree/start-quest-button';
import { AppNav } from '@/components/nav/app-nav';

// This page lists templates (static) but the "already started?" state around
// it depends on live per-user data elsewhere in the app — keep it dynamic so
// it's never served from a stale cached render.
export const dynamic = 'force-dynamic';

// Demonstrates the "Easy Quest Expansion" promise end-to-end: every entry
// here comes straight from QUEST_TEMPLATES — add a template to that file and
// it appears here automatically, seedable with one click, no DB work.
export default async function QuestsGalleryPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) {
    redirect('/login');
  }

  const templates = listQuestTemplateSummaries();

  const THEME_ACCENT: Record<string, string> = {
    fitness: 'border-orange-500/40 bg-orange-950/20',
    academic: 'border-blue-500/40 bg-blue-950/20',
    social: 'border-pink-500/40 bg-pink-950/20',
    career: 'border-cyan-500/40 bg-cyan-950/20',
    creative: 'border-violet-500/40 bg-violet-950/20',
    mindfulness: 'border-teal-500/40 bg-teal-950/20',
    default: 'border-slate-500/40 bg-slate-900/20',
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppNav />
      <div className="px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold">Choose Your Next Campaign</h1>
        <p className="mt-1 text-sm text-slate-400">
          Every quest tree below is defined once in <code>quest-templates.ts</code> —
          starting one seeds a personal copy for your account.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border p-5 ${THEME_ACCENT[t.theme] ?? THEME_ACCENT.default}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t.theme}
              </p>
              <h2 className="mt-1 text-lg font-bold">{t.title}</h2>
              <p className="mt-2 text-sm text-slate-300">{t.description}</p>
              <p className="mt-3 text-xs text-slate-500">{t.nodeCount} quest nodes</p>
              <StartQuestButton templateId={t.id} />
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
