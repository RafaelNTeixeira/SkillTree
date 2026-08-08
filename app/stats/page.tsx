import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AppNav } from '@/components/nav/app-nav';
import {
  Dumbbell,
  Wind,
  BookOpen,
  Sparkles,
  MessageCircle,
  ShieldPlus,
  Trophy,
  Crown,
} from 'lucide-react';
import type { StatType } from '@/lib/supabase/database.types';

// Live character data — never serve a stale snapshot.
export const dynamic = 'force-dynamic';

const STAT_META: Record<
  StatType,
  { label: string; icon: React.ElementType; barColor: string; glow: string }
> = {
  STR: { label: 'Strength', icon: Dumbbell, barColor: 'bg-red-500', glow: 'shadow-red-500/30' },
  AGI: { label: 'Agility', icon: Wind, barColor: 'bg-emerald-500', glow: 'shadow-emerald-500/30' },
  INT: { label: 'Intellect', icon: BookOpen, barColor: 'bg-blue-500', glow: 'shadow-blue-500/30' },
  WIS: { label: 'Wisdom', icon: Sparkles, barColor: 'bg-purple-500', glow: 'shadow-purple-500/30' },
  CHA: { label: 'Charisma', icon: MessageCircle, barColor: 'bg-pink-500', glow: 'shadow-pink-500/30' },
  END: { label: 'Endurance', icon: ShieldPlus, barColor: 'bg-amber-500', glow: 'shadow-amber-500/30' },
};

// Simple RPG-style leveling curve: each level needs progressively more XP.
// Level N requires roughly 100 * N^1.5 cumulative XP — tune freely.
function levelFromXp(totalXp: number) {
  let level = 1;
  let xpForNext = 100;
  let remaining = totalXp;
  while (remaining >= xpForNext) {
    remaining -= xpForNext;
    level += 1;
    xpForNext = Math.round(100 * Math.pow(level, 1.5));
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: xpForNext };
}

export default async function StatsPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) {
    redirect('/login');
  }

  const { data: stats } = await supabase
    .from('user_stats')
    .select('total_str, total_agi, total_int, total_wis, total_cha, total_end')
    .eq('user_id', authData.user.id)
    .single();

  const statValues: Record<StatType, number> = {
    STR: stats?.total_str ?? 0,
    AGI: stats?.total_agi ?? 0,
    INT: stats?.total_int ?? 0,
    WIS: stats?.total_wis ?? 0,
    CHA: stats?.total_cha ?? 0,
    END: stats?.total_end ?? 0,
  };

  const totalXp = Object.values(statValues).reduce((sum, v) => sum + v, 0);
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(totalXp);
  const levelProgressPct = Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100));

  // Completed quest counts, across every tree this user has.
  const { data: trees } = await supabase
    .from('skill_trees')
    .select('id, title, theme')
    .eq('user_id', authData.user.id);

  const treeSummaries = await Promise.all(
    (trees ?? []).map(async (tree) => {
      const { count: totalCount } = await supabase
        .from('nodes')
        .select('id', { count: 'exact', head: true })
        .eq('tree_id', tree.id);

      const { data: nodeIdsRows } = await supabase
        .from('nodes')
        .select('id')
        .eq('tree_id', tree.id);
      const nodeIds = (nodeIdsRows ?? []).map((n) => n.id);

      const { count: completedCount } = await supabase
        .from('user_progress')
        .select('node_id', { count: 'exact', head: true })
        .eq('user_id', authData.user.id)
        .eq('status', 'Completed')
        .in('node_id', nodeIds.length > 0 ? nodeIds : ['00000000-0000-0000-0000-000000000000']);

      return {
        id: tree.id,
        title: tree.title,
        theme: tree.theme,
        total: totalCount ?? 0,
        completed: completedCount ?? 0,
      };
    })
  );

  const totalNodesCompleted = treeSummaries.reduce((sum, t) => sum + t.completed, 0);
  const totalNodesAcrossTrees = treeSummaries.reduce((sum, t) => sum + t.total, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppNav />

      <div className="mx-auto max-w-3xl px-6 py-10">
        {/* Character header */}
        <div className="flex items-center gap-4 rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-900 to-slate-950 p-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-400/10">
            <Crown className="h-8 w-8 text-amber-400" />
          </div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-wide text-slate-400">Character Level</p>
            <p className="text-3xl font-bold text-amber-300">{level}</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${levelProgressPct}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {xpIntoLevel} / {xpForNextLevel} XP to level {level + 1} &middot; {totalXp} XP total
            </p>
          </div>
        </div>

        {/* Stat bars */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(Object.keys(STAT_META) as StatType[]).map((stat) => {
            const { label, icon: Icon, barColor, glow } = STAT_META[stat];
            const value = statValues[stat];
            // Scale bars relative to the highest stat so growth is visible
            // relative to your own build, not an arbitrary fixed max.
            const maxValue = Math.max(1, ...Object.values(statValues));
            const pct = Math.round((value / maxValue) * 100);

            return (
              <div
                key={stat}
                className={`rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-lg ${glow}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-slate-300" />
                    <span className="text-sm font-semibold">{label}</span>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-slate-200">{value}</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${barColor} transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Quest completion summary */}
        <div className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Campaign Progress ({totalNodesCompleted}/{totalNodesAcrossTrees} quests completed)
            </h2>
          </div>

          {treeSummaries.length === 0 ? (
            <p className="text-sm text-slate-500">
              You haven&apos;t started any campaigns yet — head to Quests to pick one.
            </p>
          ) : (
            <div className="space-y-2">
              {treeSummaries.map((tree) => {
                const pct = tree.total > 0 ? Math.round((tree.completed / tree.total) * 100) : 0;
                return (
                  <a
                    key={tree.id}
                    href={`/tree/${tree.id}`}
                    className="block rounded-lg border border-slate-800 bg-slate-900 p-3 transition-colors hover:border-amber-400/40"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{tree.title}</span>
                      <span className="text-slate-400">
                        {tree.completed}/{tree.total}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
