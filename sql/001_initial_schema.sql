-- =========================================================================
-- RPG Skill Tree — Initial Schema
-- =========================================================================
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- Safe to run once on a fresh project. Uses `IF NOT EXISTS` guards where
-- practical so re-running after a partial failure doesn't blow up.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. Extensions
-- -------------------------------------------------------------------------
create extension if not exists "pgcrypto"; -- for gen_random_uuid()

-- -------------------------------------------------------------------------
-- 2. Enums
-- -------------------------------------------------------------------------

-- Stat category a node contributes XP toward when completed.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'stat_type') then
    create type stat_type as enum ('STR', 'AGI', 'INT', 'WIS', 'CHA', 'END');
  end if;
end$$;

-- Lifecycle status of a node for a specific user.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'node_status') then
    create type node_status as enum ('Locked', 'Available', 'Completed');
  end if;
end$$;

-- -------------------------------------------------------------------------
-- 3. Tables
-- -------------------------------------------------------------------------

-- A skill tree is a themed collection of quest nodes owned by a user.
-- (Trees can also be "templates" with user_id = null — see quest-templates.ts —
-- but every tree a user actually plays is a personal copy tied to their id.)
create table if not exists public.skill_trees (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  description text,
  theme       text not null default 'default', -- e.g. 'fitness', 'academic', 'social'
  template_id text,                              -- traceability back to quest-templates.ts
  created_at  timestamptz not null default now()
);

-- A single quest / milestone within a tree.
create table if not exists public.nodes (
  id             uuid primary key default gen_random_uuid(),
  tree_id        uuid not null references public.skill_trees(id) on delete cascade,
  title          text not null,
  description    text,
  xp_reward      integer not null default 100 check (xp_reward >= 0),
  stat_category  stat_type not null,
  target_metric  text,              -- human-readable goal, e.g. "Run 5km" or "Read 12 books"
  is_boss_node   boolean not null default false,
  position_x     double precision not null default 0, -- cached React Flow layout coords
  position_y     double precision not null default 0,
  created_at     timestamptz not null default now()
);

-- Prerequisite relationships between nodes (directed edges: source -> target).
-- A target node cannot become 'Available' until all its source prerequisites
-- are 'Completed' (enforced in application logic / the trigger below).
create table if not exists public.edges (
  id               uuid primary key default gen_random_uuid(),
  source_node_id   uuid not null references public.nodes(id) on delete cascade,
  target_node_id   uuid not null references public.nodes(id) on delete cascade,
  created_at       timestamptz not null default now(),
  constraint edges_no_self_loop check (source_node_id <> target_node_id),
  constraint edges_unique unique (source_node_id, target_node_id)
);

-- Per-user progress on a given node.
create table if not exists public.user_progress (
  user_id         uuid not null references auth.users(id) on delete cascade,
  node_id         uuid not null references public.nodes(id) on delete cascade,
  current_metric  numeric not null default 0, -- progress toward target_metric, e.g. km run so far
  status          node_status not null default 'Locked',
  completed_at    timestamptz,
  updated_at      timestamptz not null default now(),
  primary key (user_id, node_id)
);

-- Aggregate RPG stats per user. One row per user, columns default to 0.
create table if not exists public.user_stats (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  total_str  integer not null default 0,
  total_agi  integer not null default 0,
  total_int  integer not null default 0,
  total_wis  integer not null default 0,
  total_cha  integer not null default 0,
  total_end  integer not null default 0,
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------------------
-- 4. Helpful indexes
-- -------------------------------------------------------------------------
create index if not exists idx_nodes_tree_id on public.nodes(tree_id);
create index if not exists idx_edges_source on public.edges(source_node_id);
create index if not exists idx_edges_target on public.edges(target_node_id);
create index if not exists idx_user_progress_user on public.user_progress(user_id);
create index if not exists idx_user_progress_node on public.user_progress(node_id);
create index if not exists idx_skill_trees_user on public.skill_trees(user_id);

-- -------------------------------------------------------------------------
-- 5. Trigger: award XP to user_stats when a node is completed
-- -------------------------------------------------------------------------
-- Split into two triggers on purpose:
--   - A BEFORE UPDATE trigger only stamps `completed_at` — only BEFORE
--     triggers can mutate NEW, so this has to run first.
--   - An AFTER UPDATE trigger awards XP and unlocks dependents. This MUST
--     be AFTER: it checks whether a dependent's prerequisites are all
--     Completed by querying `user_progress`, and a BEFORE trigger would see
--     the row currently being updated still in its OLD state (the write
--     hasn't landed yet), silently breaking single-prerequisite unlocks.

create or replace function public.stamp_node_completed_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'Completed'
     and (old.status is distinct from 'Completed')
     and new.completed_at is null then
    new.completed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_stamp_node_completed_at on public.user_progress;

create trigger trg_stamp_node_completed_at
before update on public.user_progress
for each row
execute function public.stamp_node_completed_at();

create or replace function public.handle_node_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_xp_reward     integer;
  v_stat_category stat_type;
  v_dependent     record;
  v_all_done      boolean;
begin
  -- Only act on a genuine transition into 'Completed'.
  if new.status = 'Completed' and (old.status is distinct from 'Completed') then

    select xp_reward, stat_category into v_xp_reward, v_stat_category
    from public.nodes
    where id = new.node_id;

    -- Add XP to the correct stat column based on the node's stat_category.
    insert into public.user_stats (user_id)
    values (new.user_id)
    on conflict (user_id) do nothing;

    update public.user_stats
    set
      total_str  = total_str  + case when v_stat_category = 'STR' then v_xp_reward else 0 end,
      total_agi  = total_agi  + case when v_stat_category = 'AGI' then v_xp_reward else 0 end,
      total_int  = total_int  + case when v_stat_category = 'INT' then v_xp_reward else 0 end,
      total_wis  = total_wis  + case when v_stat_category = 'WIS' then v_xp_reward else 0 end,
      total_cha  = total_cha  + case when v_stat_category = 'CHA' then v_xp_reward else 0 end,
      total_end  = total_end  + case when v_stat_category = 'END' then v_xp_reward else 0 end,
      updated_at = now()
    where user_id = new.user_id;

    -- Unlock any dependent nodes whose prerequisites are now fully met.
    -- Running AFTER guarantees this node's own row already reads back as
    -- 'Completed', so single-prerequisite chains unlock correctly.
    for v_dependent in
      select distinct e.target_node_id
      from public.edges e
      where e.source_node_id = new.node_id
    loop
      select not exists (
        select 1
        from public.edges e2
        left join public.user_progress up2
          on up2.node_id = e2.source_node_id and up2.user_id = new.user_id
        where e2.target_node_id = v_dependent.target_node_id
          and coalesce(up2.status, 'Locked') <> 'Completed'
      ) into v_all_done;

      if v_all_done then
        insert into public.user_progress (user_id, node_id, status)
        values (new.user_id, v_dependent.target_node_id, 'Available')
        on conflict (user_id, node_id)
          do update set status = 'Available'
          where public.user_progress.status = 'Locked';
      end if;
    end loop;

  end if;

  return new;
end;
$$;

drop trigger if exists trg_handle_node_completion on public.user_progress;

create trigger trg_handle_node_completion
after update on public.user_progress
for each row
execute function public.handle_node_completion();

-- Also handle the (rarer) case where a row is INSERTed directly as 'Completed'.
create or replace function public.handle_node_completion_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_xp_reward     integer;
  v_stat_category stat_type;
  v_dependent     record;
  v_all_done      boolean;
begin
  if new.status = 'Completed' then
    select xp_reward, stat_category into v_xp_reward, v_stat_category
    from public.nodes where id = new.node_id;

    insert into public.user_stats (user_id) values (new.user_id) on conflict (user_id) do nothing;

    update public.user_stats
    set
      total_str  = total_str  + case when v_stat_category = 'STR' then v_xp_reward else 0 end,
      total_agi  = total_agi  + case when v_stat_category = 'AGI' then v_xp_reward else 0 end,
      total_int  = total_int  + case when v_stat_category = 'INT' then v_xp_reward else 0 end,
      total_wis  = total_wis  + case when v_stat_category = 'WIS' then v_xp_reward else 0 end,
      total_cha  = total_cha  + case when v_stat_category = 'CHA' then v_xp_reward else 0 end,
      total_end  = total_end  + case when v_stat_category = 'END' then v_xp_reward else 0 end,
      updated_at = now()
    where user_id = new.user_id;

    -- Unlock dependents here too, so a node inserted directly as 'Completed'
    -- behaves the same as one completed via UPDATE.
    for v_dependent in
      select distinct e.target_node_id
      from public.edges e
      where e.source_node_id = new.node_id
    loop
      select not exists (
        select 1
        from public.edges e2
        left join public.user_progress up2
          on up2.node_id = e2.source_node_id and up2.user_id = new.user_id
        where e2.target_node_id = v_dependent.target_node_id
          and coalesce(up2.status, 'Locked') <> 'Completed'
      ) into v_all_done;

      if v_all_done then
        insert into public.user_progress (user_id, node_id, status)
        values (new.user_id, v_dependent.target_node_id, 'Available')
        on conflict (user_id, node_id)
          do update set status = 'Available'
          where public.user_progress.status = 'Locked';
      end if;
    end loop;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_handle_node_completion_insert on public.user_progress;

create trigger trg_handle_node_completion_insert
after insert on public.user_progress
for each row
execute function public.handle_node_completion_insert();

-- -------------------------------------------------------------------------
-- 6. Row Level Security
-- -------------------------------------------------------------------------
alter table public.skill_trees   enable row level security;
alter table public.nodes         enable row level security;
alter table public.edges         enable row level security;
alter table public.user_progress enable row level security;
alter table public.user_stats    enable row level security;

-- skill_trees: a user can only see / manage their own trees.
drop policy if exists "Users can view own trees" on public.skill_trees;
create policy "Users can view own trees"
  on public.skill_trees for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own trees" on public.skill_trees;
create policy "Users can insert own trees"
  on public.skill_trees for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own trees" on public.skill_trees;
create policy "Users can update own trees"
  on public.skill_trees for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own trees" on public.skill_trees;
create policy "Users can delete own trees"
  on public.skill_trees for delete
  using (auth.uid() = user_id);

-- nodes: visible/editable only if the parent tree belongs to the user.
drop policy if exists "Users can view nodes of own trees" on public.nodes;
create policy "Users can view nodes of own trees"
  on public.nodes for select
  using (
    exists (
      select 1 from public.skill_trees t
      where t.id = nodes.tree_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Users can manage nodes of own trees" on public.nodes;
create policy "Users can manage nodes of own trees"
  on public.nodes for all
  using (
    exists (
      select 1 from public.skill_trees t
      where t.id = nodes.tree_id and t.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.skill_trees t
      where t.id = nodes.tree_id and t.user_id = auth.uid()
    )
  );

-- edges: same ownership check, traced through the source node's tree.
drop policy if exists "Users can view edges of own trees" on public.edges;
create policy "Users can view edges of own trees"
  on public.edges for select
  using (
    exists (
      select 1 from public.nodes n
      join public.skill_trees t on t.id = n.tree_id
      where n.id = edges.source_node_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Users can manage edges of own trees" on public.edges;
create policy "Users can manage edges of own trees"
  on public.edges for all
  using (
    exists (
      select 1 from public.nodes n
      join public.skill_trees t on t.id = n.tree_id
      where n.id = edges.source_node_id and t.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.nodes n
      join public.skill_trees t on t.id = n.tree_id
      where n.id = edges.source_node_id and t.user_id = auth.uid()
    )
  );

-- user_progress: strictly own rows only.
drop policy if exists "Users can view own progress" on public.user_progress;
create policy "Users can view own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can manage own progress" on public.user_progress;
create policy "Users can manage own progress"
  on public.user_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- user_stats: strictly own row only. Insert/update generally happens via the
-- trigger (security definer), but we still allow the user direct read access
-- and a safety-valve insert/update in case client code needs to initialize it.
drop policy if exists "Users can view own stats" on public.user_stats;
create policy "Users can view own stats"
  on public.user_stats for select
  using (auth.uid() = user_id);

drop policy if exists "Users can upsert own stats" on public.user_stats;
create policy "Users can upsert own stats"
  on public.user_stats for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own stats" on public.user_stats;
create policy "Users can update own stats"
  on public.user_stats for update
  using (auth.uid() = user_id);

-- -------------------------------------------------------------------------
-- 7. Convenience view: a node joined with the current user's progress
-- -------------------------------------------------------------------------
-- Simplifies client-side fetching — one round trip gets node data + status.
create or replace view public.nodes_with_progress as
select
  n.*,
  up.user_id       as progress_user_id,
  up.status        as status,
  up.current_metric,
  up.completed_at
from public.nodes n
left join public.user_progress up on up.node_id = n.id and up.user_id = auth.uid();

comment on view public.nodes_with_progress is
  'Nodes joined with the calling user''s progress row (RLS-respecting via auth.uid()).';
