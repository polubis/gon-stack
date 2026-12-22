-- Parallel reads materialize the same due charges (VYB-1344). An expense is
-- unique twice: by (user, id) and by (user, rule, occurrence date). An upsert
-- arbitrates one of the two only, so the loser of a race failed on the other
-- with 23505. `on conflict do nothing` without a target covers both, and
-- PostgREST cannot express it, hence a function. Both constraints stay.
--
-- Runs as the caller: RLS applies. Returns the days this call really created.

create function public.insert_recurring_expenses(p_rule_id text, p_days date[])
returns setof date
language sql
security invoker
set search_path = ''
as $$
  insert into public.expenses (
    user_id, id, merchant, date, amount, category_id, payment_method,
    is_bill, source, recurring_id, occurrence_date
  )
  select
    r.user_id,
    r.id || ':' || to_char(d.day, 'YYYY-MM-DD'),
    r.name,
    (d.day + time '12:00') at time zone 'UTC',
    r.cost,
    r.category_id,
    r.payment_method,
    true,
    'manual',
    r.id,
    d.day
  from public.recurring_expenses r
  cross join unnest(p_days) as d(day)
  where r.user_id = (select auth.uid()) and r.id = p_rule_id
  order by d.day
  on conflict do nothing
  returning occurrence_date;
$$;

revoke execute on function public.insert_recurring_expenses(text, date[]) from public, anon;
grant execute on function public.insert_recurring_expenses(text, date[]) to authenticated;
