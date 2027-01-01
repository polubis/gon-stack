-- Materializing recurring charges at the database (VYB-1344): a day that is
-- already taken is skipped whichever unique key it hits, so a parallel request
-- that lost the race gets no error. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@parka.test');

insert into public.categories (user_id, id, name, icon, color)
values ('00000000-0000-0000-0000-0000000000a1', 'fun', 'Kultura', 'star', '#ff0000');

insert into public.recurring_expenses
  (user_id, id, name, cost, interval, start_date, payment_method, category_id)
values
  ('00000000-0000-0000-0000-0000000000a1', 'r1', 'Netflix', 45, 'weekly', '2026-11-01', 'card', 'fun'),
  ('00000000-0000-0000-0000-0000000000a1', 'r0', 'Old free rule', 0, 'monthly', '2026-11-01', 'card', 'fun');

-- Each unique key taken on its own: the day under another id, and the id
-- under another day.
insert into public.expenses
  (user_id, id, merchant, date, amount, category_id, recurring_id, occurrence_date)
values
  ('00000000-0000-0000-0000-0000000000a1', 'other-id', 'Netflix', '2026-11-01T12:00Z', 45, 'fun', 'r1', '2026-11-01'),
  ('00000000-0000-0000-0000-0000000000a1', 'r1:2026-11-08', 'Netflix', '2026-11-08T12:00Z', 45, 'fun', null, null);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2"}', true);
select is_empty(
  $$select public.insert_recurring_expenses('r1', array['2026-11-15']::date[])$$,
  'another owner cannot charge the rule');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', true);
select is_empty(
  $$select public.insert_recurring_expenses('r1', array['2026-11-01']::date[])$$,
  'a day already charged under another id is skipped');
select is_empty(
  $$select public.insert_recurring_expenses('r1', array['2026-11-08']::date[])$$,
  'an id already taken is skipped');
select results_eq(
  $$select public.insert_recurring_expenses('r1', array['2026-11-01', '2026-11-08', '2026-11-15']::date[])$$,
  $$values ('2026-11-15'::date)$$,
  'only the days really created are returned');
select is_empty(
  $$select public.insert_recurring_expenses('r1', array['2026-11-15']::date[])$$,
  'repeating is a no-op');
select results_eq(
  $$select id, date, amount::int, is_bill from public.expenses where occurrence_date = '2026-11-15'$$,
  $$values ('r1:2026-11-15', '2026-11-15T12:00Z'::timestamptz, 45, true)$$,
  'the charge is an ordinary bill at noon UTC');

select is_empty(
  $$select public.insert_recurring_expenses('r0', array['2026-11-01', '2026-12-01']::date[])$$,
  'a rule with a 0 cost creates no 0 expense');

reset role;
set local role anon;
select throws_ok(
  $$select public.insert_recurring_expenses('r1', array['2026-11-22']::date[])$$,
  '42501', null, 'anonymous cannot call it');

select * from finish();
rollback;
