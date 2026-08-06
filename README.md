# RPG-Style Habit & Goal Skill Tree

Turn personal-development goals into an interactive, gamified dependency
graph. Complete a quest node to earn XP toward one of six RPG stats
(`STR`, `AGI`, `INT`, `WIS`, `CHA`, `END`) and unlock the next nodes in the tree.

## Stack
- **Next.js** (App Router) + React
- **Tailwind CSS** + shadcn/ui conventions
- **@xyflow/react** for the interactive node graph
- **Supabase** (Postgres + Auth + RLS)
- **lucide-react** for stat/RPG icons

## Project layout
```
sql/001_initial_schema.sql        -- run this once in the Supabase SQL editor
lib/quest-templates.ts            -- ⭐ edit this file to add new quests/trees
lib/seed-quest-template.ts        -- turns a template into real DB rows for a user
lib/supabase/{client,server}.ts   -- Supabase client factories (browser / server)
lib/supabase/database.types.ts    -- hand-written types mirroring the SQL schema
components/skill-tree/
  quest-node.tsx                  -- custom React Flow node (Locked/Available/Completed styling)
  skill-tree-flow.tsx             -- fetches a tree and renders the React Flow canvas
  start-quest-button.tsx          -- client button that seeds a template via a Server Action
app/tree/[treeId]/page.tsx        -- renders one active skill tree + the user's stat bar
app/quests/page.tsx               -- gallery of every available template, one-click start
app/actions/seed-quest.ts         -- Server Action wrapping seedQuestTemplate()
```

## Setup
1. Create a Supabase project and grab the URL + anon key.
2. Paste `sql/001_initial_schema.sql` into the Supabase SQL editor and run it.
   This creates the `stat_type` / `node_status` enums, all five tables,
   indexes, the XP-award trigger, and RLS policies.
3. `npm install`
4. Add a `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. `npm run dev`, sign a user in via Supabase Auth, then visit `/quests`.

## Adding a new quest tree (the whole point)
You never touch the database directly. Open `lib/quest-templates.ts` and:

```ts
const myNewTree: QuestTemplate = {
  id: 'my-new-tree',
  title: 'My New Tree',
  description: '...',
  theme: 'fitness',
  nodes: [
    { localId: 'a', title: 'Step 1', description: '...', xpReward: 100, statCategory: 'STR', targetMetric: '...' },
    { localId: 'b', title: 'Step 2', description: '...', xpReward: 200, statCategory: 'END', targetMetric: '...' },
  ],
  edges: [{ from: 'a', to: 'b' }],
};

export const QUEST_TEMPLATES: QuestTemplate[] = [
  // ...existing templates,
  myNewTree,
];
```

That's it — it now shows up in `/quests` and is fully seedable via
`seedQuestTemplate(supabase, userId, 'my-new-tree')`.

## Included starter templates
| id | Title | Stats | Nodes |
|---|---|---|---|
| `iron-runner-campaign` | The Iron Runner Campaign | AGI, END | 5 |
| `scholars-ascent` | Scholar's Ascent | INT, WIS | 5 |
| `iron-body-protocol` | Iron Body Protocol | STR, END | 4 |
| `silver-tongue-path` | The Silver Tongue Path | CHA | 4 |
| `the-mindful-mind` | The Mindful Mind | WIS | 4 |
| `builders-guild` | The Builder's Guild | INT, CHA | 4 |

## How XP / unlocking works
- `user_progress.status` starts `'Available'` for root nodes (no prerequisite
  edges) and `'Locked'` for everything else — set by `seedQuestTemplate`.
- When the client updates a row's `status` to `'Completed'`, the
  `trg_handle_node_completion` trigger (SQL step 5):
  1. Adds `nodes.xp_reward` to the matching `user_stats` column based on
     `nodes.stat_category`.
  2. Checks every direct dependent (`edges.target_node_id`); if *all* of a
     dependent's prerequisites are now Completed, it flips that dependent
     from `'Locked'` to `'Available'`.
- The UI just re-reads `nodes_with_progress` after each completion — all the
  unlocking logic lives in the database, so it's correct regardless of which
  client (web, mobile, script) triggers the completion.
