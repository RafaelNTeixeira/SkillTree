'use client';

import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Lock,
  CheckCircle2,
  Swords,
  Dumbbell,
  Wind,
  BookOpen,
  Sparkles,
  MessageCircle,
  ShieldPlus,
  Crown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StatType, NodeStatus } from '@/lib/supabase/database.types';

// Maps each RPG stat to a representative icon so the graph reads at a glance.
const STAT_ICON: Record<StatType, React.ElementType> = {
  STR: Dumbbell,
  AGI: Wind,
  INT: BookOpen,
  WIS: Sparkles,
  CHA: MessageCircle,
  END: ShieldPlus,
};

const STAT_LABEL: Record<StatType, string> = {
  STR: 'Strength',
  AGI: 'Agility',
  INT: 'Intellect',
  WIS: 'Wisdom',
  CHA: 'Charisma',
  END: 'Endurance',
};

export interface QuestNodeData {
  title: string;
  description: string | null;
  xpReward: number;
  statCategory: StatType;
  targetMetric: string | null;
  isBossNode: boolean;
  status: NodeStatus;
  onComplete?: (nodeId: string) => void;
  // xyflow's Node<T> generic requires T to extend Record<string, unknown>.
  [key: string]: unknown;
}

/**
 * Visual language:
 *  - Locked:     desaturated, dashed border, lock icon overlay, no interaction.
 *  - Available:  full color, glowing ring, inviting the user to act.
 *  - Completed:  solid filled accent, checkmark badge, subdued glow.
 *  - Boss nodes: larger, crown badge, gold accent regardless of stat color.
 */
function QuestNodeComponent({ id, data: rawData }: NodeProps) {
  // NodeTypes requires components to accept the general NodeProps shape
  // (data: Record<string, unknown>) rather than our specific QuestNodeData —
  // requiring the narrower type directly causes a TS variance error when
  // this component is placed in the `nodeTypes` map. Narrow it here instead.
  const data = rawData as unknown as QuestNodeData;

  const StatIcon = STAT_ICON[data.statCategory];
  const isLocked = data.status === 'Locked';
  const isCompleted = data.status === 'Completed';
  const isAvailable = data.status === 'Available';

  return (
    <div
      className={cn(
        'relative rounded-xl border-2 px-4 py-3 shadow-md transition-all duration-200 select-none',
        'w-56',
        data.isBossNode && 'w-64 rounded-2xl border-[3px]',
        isLocked &&
          'pointer-events-none border-slate-700 bg-slate-900/60 text-slate-500 opacity-60 grayscale',
        isAvailable &&
          !data.isBossNode &&
          'border-amber-400 bg-slate-800 text-slate-100 shadow-amber-400/30 ring-2 ring-amber-400/40 hover:scale-[1.03] hover:shadow-amber-400/50 cursor-pointer',
        isAvailable &&
          data.isBossNode &&
          'border-yellow-400 bg-gradient-to-br from-purple-950 to-slate-900 text-yellow-100 shadow-yellow-400/40 ring-2 ring-yellow-400/50 hover:scale-[1.03] cursor-pointer',
        isCompleted &&
          !data.isBossNode &&
          'pointer-events-none border-emerald-500 bg-emerald-950/60 text-emerald-100 shadow-emerald-500/20',
        isCompleted &&
          data.isBossNode &&
          'pointer-events-none border-emerald-400 bg-gradient-to-br from-emerald-950 to-slate-900 text-emerald-100 shadow-emerald-400/30'
      )}
      onClick={() => {
        if (isAvailable && data.onComplete) data.onComplete(id);
      }}
      role={isAvailable ? 'button' : undefined}
      aria-disabled={!isAvailable}
    >
      <Handle type="target" position={Position.Top} className="!bg-slate-500" />
      <Handle type="source" position={Position.Bottom} className="!bg-slate-500" />

      {/* Status badge, top-right corner */}
      <div className="absolute -top-2 -right-2">
        {isLocked && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 border border-slate-600">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
          </span>
        )}
        {isCompleted && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-950" />
          </span>
        )}
        {data.isBossNode && !isLocked && (
          <span className="absolute -top-3 -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-yellow-400">
            <Crown className="h-3.5 w-3.5 text-yellow-950" />
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            isLocked && 'bg-slate-800',
            isAvailable && !data.isBossNode && 'bg-amber-400/20',
            isAvailable && data.isBossNode && 'bg-yellow-400/20',
            isCompleted && 'bg-emerald-500/20'
          )}
        >
          {data.isBossNode ? (
            <Swords className="h-4 w-4" />
          ) : (
            <StatIcon className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">{data.title}</p>
          <p className="text-[11px] uppercase tracking-wide opacity-70">
            {STAT_LABEL[data.statCategory]} &middot; {data.xpReward} XP
          </p>
        </div>
      </div>

      {data.targetMetric && (
        <p className="mt-2 text-xs leading-snug opacity-80">{data.targetMetric}</p>
      )}

      {isAvailable && (
        <p className="mt-2 text-[11px] font-medium text-amber-300/90">
          Click to mark as completed →
        </p>
      )}
    </div>
  );
}

export const QuestNode = memo(QuestNodeComponent);
