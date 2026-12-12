-- Task keys at the database: the insert trigger always assigns the account's
-- next key (whatever the app sends as placeholder), the update trigger keeps
-- it. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, instance_id, aud, role, email)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test');
insert into public.time_categories (user_id, id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'work', 'Praca')
on conflict do nothing;
insert into public.time_priorities (user_id, id, name, value)
values ('00000000-0000-0000-0000-0000000000a1', 'high', 'Wysoki', 9)
on conflict do nothing;

-- The app sends an empty placeholder: the trigger replaces it.
insert into public.time_tasks (user_id, id, title, category_id, priority_id, key)
values
  ('00000000-0000-0000-0000-0000000000a1', 't1', 'Pierwsze', 'work', 'high', ''),
  ('00000000-0000-0000-0000-0000000000a1', 't2', 'Drugie', 'work', 'high', '');

select matches(
  (select key from public.time_tasks where id = 't1'),
  '^[A-Z]{3}-[0-9]+$',
  'a new task gets a generated key, not the placeholder');
select isnt(
  (select key from public.time_tasks where id = 't1'),
  (select key from public.time_tasks where id = 't2'),
  'two new tasks get different keys');
select is(
  (select split_part(key, '-', 2)::int from public.time_tasks where id = 't2')
    - (select split_part(key, '-', 2)::int from public.time_tasks where id = 't1'),
  1, 'keys count up one by one');

create temp table before_upsert as select key from public.time_tasks where id = 't1';

-- Upsert of an existing task (the app upserts) leaves its key alone.
insert into public.time_tasks (user_id, id, title, category_id, priority_id, key)
values ('00000000-0000-0000-0000-0000000000a1', 't1', 'Zmienione', 'work', 'high', '')
on conflict (user_id, id) do update set title = excluded.title;
select is(
  (select title from public.time_tasks where id = 't1'),
  'Zmienione', 'the upsert updated the task');
select is(
  (select key from public.time_tasks where id = 't1'),
  (select key from before_upsert),
  'the upsert kept the key');

select * from finish();
rollback;
