import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SkillTreeFlow } from '@/components/skill-tree/skill-tree-flow';
import { signOutAction } from '@/app/actions/sign-out';
import { Dumbbell, Wind, BookOpen, Sparkles, MessageCircle, ShieldPlus, LogOut } from 'lucide-react';
import { AppNav } from '@/components/nav/app-nav';

// Always re-fetch on navigation — this page shows live quest progress and
// must never serve a cached snapshot from before the latest completion.
export const dynamic = 'force-dynamic';

interface TreePageProps {
  params: Promise<{ treeId: string }>;
}

// Server Component: does the auth + initial data check, then hands off to
// the client-rendered React Flow canvas for interactivity.
export default async function TreePage({ params }: TreePageProps) {
  const { treeId } = await params;
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) {
    redirect('/login');
  }

  const { data: tree } = await supabase
    .from('skill_trees')
    .select('id, title, description, theme')
    .eq('id', treeId)
    .single();

  const { data: stats } = await supabase
    .from('user_stats')
    .select('total_str, total_agi, total_int, total_wis, total_cha, total_end')
    .eq('user_id', authData.user.id)
    .single();

  if (!tree) {
    return (
      <div className="p-8 text-slate-300">
        <p>This skill tree doesn&apos;t exist, or you don&apos;t have access to it.</p>
      </div>
    );
  }

  const statEntries = [
    { label: 'STR', icon: Dumbbell, value: stats?.total_str ?? 0 },
    { label: 'AGI', icon: Wind, value: stats?.total_agi ?? 0 },
    { label: 'INT', icon: BookOpen, value: stats?.total_int ?? 0 },
    { label: 'WIS', icon: Sparkles, value: stats?.total_wis ?? 0 },
    { label: 'CHA', icon: MessageCircle, value: stats?.total_cha ?? 0 },
    { label: 'END', icon: ShieldPlus, value: stats?.total_end ?? 0 },
  ];

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <AppNav />
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-lg font-bold">{tree.title}</h1>
          {tree.description && (
            <p className="text-sm text-slate-400">{tree.description}</p>
          )}
        </div>
        <div className="flex items-center gap-4">
          {statEntries.map(({ label, icon: Icon, value }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5"
              title={label}
            >
              <Icon className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-semibold tabular-nums">{value}</span>
            </div>
          ))}
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-400 transition-colors hover:border-red-500/40 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="flex-1 p-4">
        <SkillTreeFlow treeId={tree.id} userId={authData.user.id} />
      </main>
    </div>
  );
}
