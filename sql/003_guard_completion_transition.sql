-- =========================================================================
-- Fix: reject re-completing (or skip-completing) a node from the database
-- =========================================================================
-- Previously, only the frontend prevented clicking an already-Completed or
-- still-Locked node — a UI bug, stale render, or any future client change
-- could bypass that and silently "complete" a node again. This adds a hard
-- guard in the database itself: a node can only transition to 'Completed'
-- if its current status is 'Available'. Any other attempt (Locked ->
-- Completed, or Completed -> Completed) is rejected with a clear error
-- instead of silently succeeding or no-op'ing.
--
-- Run this in the Supabase SQL editor on top of 001 and 002.
-- =========================================================================

create or replace function public.guard_node_completion_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'Completed' and old.status is distinct from 'Available' then
    raise exception
      'Cannot complete this quest: it is currently "%", not "Available". Complete its prerequisites first.',
      old.status
      using errcode = '22023'; -- invalid_parameter_value
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_node_completion_transition on public.user_progress;

-- Trigger names on the same table/timing/event fire in alphabetical order.
-- "trg_guard_..." sorts before "trg_stamp_..." (the completed_at stamper
-- from 001), so this guard runs first and can abort the whole UPDATE before
-- anything else touches the row.
create trigger trg_guard_node_completion_transition
before update on public.user_progress
for each row
execute function public.guard_node_completion_transition();
