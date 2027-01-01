-- Recurring accrual never writes a 0 amount expense: a rule whose cost is 0
-- (an old rule saved before amounts had to be above 0, VYB-1526) creates no
-- occurrence. Same signature, so generated types stay as they are.
create or replace function public.insert_recurring_expenses(p_rule_id text, p_days date[])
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
  where r.user_id = (select auth.uid())
    and r.id = p_rule_id
    and r.cost > 0
  order by d.day
  on conflict do nothing
  returning occurrence_date;
$$;
