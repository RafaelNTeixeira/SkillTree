'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { createClient } from '@/lib/supabase/client';
import { QuestNode, type QuestNodeData } from './quest-node';
import type { NodeStatus, StatType } from '@/lib/supabase/database.types';

interface SkillTreeFlowProps {
  treeId: string;
  userId: string;
}

// Registers our custom node type with React Flow. Declared outside the
// component so it isn't recreated (and doesn't warn) on every render.
const nodeTypes = { questNode: QuestNode };

type RawNodeRow = {
  id: string;
  title: string;
  description: string | null;
  xp_reward: number;
  stat_category: StatType;
  target_metric: string | null;
  is_boss_node: boolean;
  position_x: number;
  position_y: number;
  status: NodeStatus | null; // null if no user_progress row exists yet
};

type RawEdgeRow = {
  id: string;
  source_node_id: string;
  target_node_id: string;
};

export function SkillTreeFlow({ treeId, userId }: SkillTreeFlowProps) {
  const supabase = useMemo(() => createClient(), []);
  const [flowNodes, setFlowNodes] = useState<Node<QuestNodeData>[]>([]);
  const [flowEdges, setFlowEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTree = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Nodes joined with this user's progress (falls back to 'Locked' if no
    // row exists yet, which shouldn't normally happen once seeded).
    const { data: nodeRows, error: nodeError } = await supabase
      .from('nodes_with_progress')
      .select(
        'id, title, description, xp_reward, stat_category, target_metric, is_boss_node, position_x, position_y, status'
      )
      .eq('tree_id', treeId)
      .returns<RawNodeRow[]>();

    if (nodeError) {
      setError(nodeError.message);
      setLoading(false);
      return;
    }

    const nodeIds = (nodeRows ?? []).map((n) => n.id);

    const { data: edgeRows, error: edgeError } = await supabase
      .from('edges')
      .select('id, source_node_id, target_node_id')
      .in('source_node_id', nodeIds.length > 0 ? nodeIds : ['00000000-0000-0000-0000-000000000000'])
      .returns<RawEdgeRow[]>();

    if (edgeError) {
      setError(edgeError.message);
      setLoading(false);
      return;
    }

    setFlowNodes(
      (nodeRows ?? []).map((n) => ({
        id: n.id,
        type: 'questNode',
        position: { x: n.position_x, y: n.position_y },
        data: {
          title: n.title,
          description: n.description,
          xpReward: n.xp_reward,
          statCategory: n.stat_category,
          targetMetric: n.target_metric,
          isBossNode: n.is_boss_node,
          status: n.status ?? 'Locked',
          onComplete: handleCompleteNode,
        },
      }))
    );

    setFlowEdges(
      (edgeRows ?? []).map((e) => ({
        id: e.id,
        source: e.source_node_id,
        target: e.target_node_id,
        animated: true,
        style: { stroke: '#64748b', strokeWidth: 1.5 },
      }))
    );

    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, treeId]);

  const isCompletingRef = useRef(false);

  // Marks a node Completed for this user. The `handle_node_completion`
  // trigger takes care of awarding XP to user_stats and unlocking any
  // dependents whose other prerequisites are already done — we just
  // reload afterward to reflect the new state.
  //
  // Two layers of defense against re-completing a node that's already
  // Completed (or skip-completing one that's still Locked):
  //   1. `isCompletingRef` blocks a second click from firing while the
  //      first one is still in flight (closes the gap between "click" and
  //      "local state re-renders as Completed").
  //   2. The `trg_guard_node_completion_transition` DB trigger (see
  //      sql/003_guard_completion_transition.sql) rejects the write outright
  //      unless the row's current status is 'Available' — this is the real
  //      guarantee, since it holds regardless of any UI state bug.
  const handleCompleteNode = useCallback(
    async (nodeId: string) => {
      if (isCompletingRef.current) return;
      isCompletingRef.current = true;

      try {
        const { data: updatedRows, error: updateError } = await supabase
          .from('user_progress')
          .update({ status: 'Completed' })
          .eq('user_id', userId)
          .eq('node_id', nodeId)
          .select('*');

        if (updateError) {
          // The guard trigger raises a friendly message already ("Cannot
          // complete this quest: it is currently ...") — surface it as-is.
          setError(updateError.message);
          return;
        }

        if (!updatedRows || updatedRows.length === 0) {
          setError(
            'The update did not apply to any row. This usually means the ' +
              'user_progress row for this node/user does not exist yet, or a ' +
              'Row Level Security policy blocked it. Check that this node was ' +
              'seeded for your account and that you are signed in as the same user.'
          );
          return;
        }

        await loadTree();
      } finally {
        isCompletingRef.current = false;
      }
    },
    [supabase, userId, loadTree]
  );

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  // Re-bind the (fresh) onComplete handler whenever it changes, without a
  // full network refetch — keeps click handlers from going stale.
  useEffect(() => {
    setFlowNodes((prev) =>
      prev.map((n) => ({ ...n, data: { ...n.data, onComplete: handleCompleteNode } }))
    );
  }, [handleCompleteNode]);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-400">
        Loading skill tree…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center text-red-400">
        Failed to load skill tree: {error}
      </div>
    );
  }

  return (
    <div className="h-full w-full rounded-xl border border-slate-800 bg-slate-950">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        minZoom={0.3}
        maxZoom={1.5}
      >
        <Background variant={BackgroundVariant.Dots} color="#334155" gap={24} />
        <Controls className="[&>button]:bg-slate-800 [&>button]:border-slate-700 [&>button]:text-slate-200" />
        <MiniMap
          pannable
          zoomable
          className="!bg-slate-900 !border !border-slate-700"
          maskColor="rgba(15, 23, 42, 0.6)"
        />
      </ReactFlow>
    </div>
  );
}
