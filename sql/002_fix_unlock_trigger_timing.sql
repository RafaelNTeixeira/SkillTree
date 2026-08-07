-- =========================================================================
-- Fix: node-unlock logic must run AFTER the completion row is committed
-- =========================================================================
-- Bug: the original `trg_handle_node_completion` ran BEFORE UPDATE and, as
-- part of that same trigger, checked whether a dependent node's *other*
-- prerequisites were already Completed by querying `user_progress` directly.
-- In a BEFORE trigger, the row currently being updated still shows its OLD
-- status in the table — the write hasn't landed yet. For any node with a
-- single prerequisite (the common case), that check always saw "not
-- completed yet" and silently skipped the unlock, even though the XP award
-- worked fine (XP just uses `new.*`, not a fresh SELECT).
--
-- Fix: split the trigger in two.
--   1. A tiny BEFORE UPDATE trigger that only stamps `completed_at` (this
--      MUST be BEFORE, since only BEFORE triggers can mutate NEW).
--   2. An AFTER UPDATE trigger that awards XP and walks dependents — by the
--      time an AFTER trigger runs, the row is fully committed and visible
--      to any query the trigger body issues, so the unlock check is correct.
-- Run this in the Supabase SQL editor on top of `001_initial_schema.sql`.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. Drop the old (buggy) trigger + function; keep the insert-path trigger
--    and its function as-is, we'll fix them below too.
-- -------------------------------------------------------------------------
drop trigger if exists trg_handle_node_completion on public.user_progress;
drop function if exists public.handle_node_completion();

-- -------------------------------------------------------------------------
-- 2. BEFORE UPDATE: only stamp completed_at. No reads of user_progress here.
-- -------------------------------------------------------------------------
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

-- -------------------------------------------------------------------------
-- 3. AFTER UPDATE: award XP, then unlock dependents whose prerequisites are
--    now all Completed. Runs after the row is committed, so the prerequisite
--    check below sees accurate, up-to-date statuses (including this row's).
-- -------------------------------------------------------------------------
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
  if new.status = 'Completed' and (old.status is distinct from 'Completed') then

    select xp_reward, stat_category into v_xp_reward, v_stat_category
    from public.nodes
    where id = new.node_id;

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
    -- Because this runs AFTER, `new.node_id`'s own row already reads back
    -- as 'Completed' here, so single-prerequisite chains unlock correctly.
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

create trigger trg_handle_node_completion
after update on public.user_progress
for each row
execute function public.handle_node_completion();

-- -------------------------------------------------------------------------
-- 4. Same fix for the INSERT path (a row inserted directly as 'Completed'):
--    also run the full unlock walk, not just the XP award, for consistency.
-- -------------------------------------------------------------------------
drop trigger if exists trg_handle_node_completion_insert on public.user_progress;
drop function if exists public.handle_node_completion_insert();
drop function if exists public.handle_node_completion_from_insert(uuid, uuid);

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

create trigger trg_handle_node_completion_insert
after insert on public.user_progress
for each row
execute function public.handle_node_completion_insert();

-- -------------------------------------------------------------------------
-- 5. One-time repair: re-evaluate unlocks for any user who already
--    completed nodes under the buggy trigger and got stuck with dependents
--    stuck on 'Locked'. Safe to run repeatedly.
-- -------------------------------------------------------------------------
do $$
declare
  v_row record;
  v_all_done boolean;
begin
  for v_row in
    select up.user_id, e.target_node_id
    from public.user_progress up
    join public.edges e on e.source_node_id = up.node_id
    where up.status = 'Completed'
  loop
    select not exists (
      select 1
      from public.edges e2
      left join public.user_progress up2
        on up2.node_id = e2.source_node_id and up2.user_id = v_row.user_id
      where e2.target_node_id = v_row.target_node_id
        and coalesce(up2.status, 'Locked') <> 'Completed'
    ) into v_all_done;

    if v_all_done then
      insert into public.user_progress (user_id, node_id, status)
      values (v_row.user_id, v_row.target_node_id, 'Available')
      on conflict (user_id, node_id)
        do update set status = 'Available'
        where public.user_progress.status = 'Locked';
    end if;
  end loop;
end;
$$;
