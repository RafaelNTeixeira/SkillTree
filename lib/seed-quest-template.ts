/**
 * seed-quest-template.ts
 * ---------------------------------------------------------------------------
 * Turns a static `QuestTemplate` (from quest-templates.ts) into real rows in
 * Supabase for one specific user. This is the entire "Easy Quest Expansion"
 * system: add a template to the array in quest-templates.ts, then call
 * `seedQuestTemplate(userId, templateId)` — no manual SQL, no dashboard work.
 * ---------------------------------------------------------------------------
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { getQuestTemplateById, type QuestTemplate } from './quest-templates';

export interface SeedQuestTemplateResult {
  treeId: string;
  nodeIdByLocalId: Record<string, string>;
  nodesInserted: number;
  edgesInserted: number;
}

/**
 * Inserts a full skill tree (tree + nodes + edges) for `userId`, based on the
 * template registered under `templateId` in quest-templates.ts. Also seeds
 * `user_progress` rows so root nodes (no prerequisites) start 'Available'
 * and every other node starts 'Locked'.
 *
 * The client parameter is intentionally generic (`SupabaseClient<any, any, any>`)
 * rather than pinned to a specific `SupabaseClient<Database>` instantiation.
 * supabase-js has changed its `SupabaseClient` generic signature across minor
 * versions (number and meaning of type params), so accepting any client that
 * satisfies the loose base shape avoids brittle type errors whenever either
 * `@supabase/supabase-js` or `@supabase/ssr` bumps versions. Table calls below
 * still get proper typing from the string literals passed to `.from(...)`.
 *
 * Idempotency: this always creates a NEW tree instance. If you want
 * "one active copy per template per user", check for an existing
 * `skill_trees` row with the same `template_id` before calling this.
 */
export async function seedQuestTemplate(
  supabase: SupabaseClient<any, any, any>,
  userId: string,
  templateId: string
): Promise<SeedQuestTemplateResult> {
  const template = getQuestTemplateById(templateId);
  if (!template) {
    throw new Error(`Unknown quest template: "${templateId}"`);
  }

  return seedQuestTemplateFromDefinition(supabase, userId, template);
}

/**
 * Same as `seedQuestTemplate`, but takes a template object directly instead
 * of looking it up by id. Useful for one-off / user-authored templates that
 * don't live in the static registry.
 */
export async function seedQuestTemplateFromDefinition(
  supabase: SupabaseClient<any, any, any>,
  userId: string,
  template: QuestTemplate
): Promise<SeedQuestTemplateResult> {
  // 1. Create the tree.
  const { data: tree, error: treeError } = await supabase
    .from('skill_trees')
    .insert({
      user_id: userId,
      title: template.title,
      description: template.description,
      theme: template.theme,
      template_id: template.id,
    })
    .select('id')
    .single();

  if (treeError || !tree) {
    throw new Error(`Failed to create skill tree: ${treeError?.message}`);
  }

  const treeId: string = tree.id;

  // 2. Insert all nodes, capturing the mapping from localId -> real UUID.
  const nodeRows = template.nodes.map((n) => ({
    tree_id: treeId,
    title: n.title,
    description: n.description,
    xp_reward: n.xpReward,
    stat_category: n.statCategory,
    target_metric: n.targetMetric,
    is_boss_node: n.isBossNode ?? false,
    position_x: n.position?.x ?? 0,
    position_y: n.position?.y ?? 0,
  }));

  const { data: insertedNodes, error: nodesError } = await supabase
    .from('nodes')
    .insert(nodeRows)
    .select('id, title, xp_reward, stat_category, position_x, position_y');

  if (nodesError || !insertedNodes) {
    throw new Error(`Failed to insert nodes: ${nodesError?.message}`);
  }

  // Supabase doesn't guarantee insert-order-preserving returns across all
  // drivers, so map by a composite of fields that are unique within this
  // template rather than assuming array index order lines up 1:1.
  // (title + xp_reward + stat_category + position is unique per template here.)
  const nodeIdByLocalId: Record<string, string> = {};
  for (const localNode of template.nodes) {
    const match = insertedNodes.find(
      (row) =>
        row.title === localNode.title &&
        row.xp_reward === localNode.xpReward &&
        row.stat_category === localNode.statCategory &&
        row.position_x === (localNode.position?.x ?? 0) &&
        row.position_y === (localNode.position?.y ?? 0)
    );
    if (!match) {
      throw new Error(
        `Could not map local node "${localNode.localId}" back to its inserted row.`
      );
    }
    nodeIdByLocalId[localNode.localId] = match.id;
  }

  // 3. Insert edges using the real node UUIDs.
  const edgeRows = template.edges.map((e) => ({
    source_node_id: nodeIdByLocalId[e.from],
    target_node_id: nodeIdByLocalId[e.to],
  }));

  const { error: edgesError } =
    edgeRows.length > 0
      ? await supabase.from('edges').insert(edgeRows)
      : { error: null };

  if (edgesError) {
    throw new Error(`Failed to insert edges: ${edgesError.message}`);
  }

  // 4. Seed initial user_progress: nodes with no prerequisite start
  //    'Available'; everything else starts 'Locked'.
  const nodesWithPrereqs = new Set(template.edges.map((e) => e.to));
  const progressRows = template.nodes.map((n) => ({
    user_id: userId,
    node_id: nodeIdByLocalId[n.localId],
    status: (nodesWithPrereqs.has(n.localId) ? 'Locked' : 'Available') as
      | 'Locked'
      | 'Available',
  }));

  const { error: progressError } = await supabase
    .from('user_progress')
    .insert(progressRows);

  if (progressError) {
    throw new Error(`Failed to seed initial progress: ${progressError.message}`);
  }

  // 5. Make sure the user has a user_stats row (idempotent no-op if it exists).
  await supabase.from('user_stats').upsert(
    { user_id: userId },
    { onConflict: 'user_id', ignoreDuplicates: true }
  );

  return {
    treeId,
    nodeIdByLocalId,
    nodesInserted: insertedNodes.length,
    edgesInserted: edgeRows.length,
  };
}

/**
 * Convenience batch helper: seed several templates at once, e.g. onboarding
 * a brand-new user with a starter pack of trees.
 */
export async function seedMultipleQuestTemplates(
  supabase: SupabaseClient<any, any, any>,
  userId: string,
  templateIds: string[]
): Promise<SeedQuestTemplateResult[]> {
  const results: SeedQuestTemplateResult[] = [];
  for (const templateId of templateIds) {
    results.push(await seedQuestTemplate(supabase, userId, templateId));
  }
  return results;
}
