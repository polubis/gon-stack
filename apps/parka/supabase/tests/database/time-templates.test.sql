-- Task templates at the database: private per owner, tied to the owner's
-- category and priority. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@parka.test');

insert into public.time_categories (user_id, id, name)
select u, 'work', 'Praca'
from unnest(array['00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2']::uuid[]) u
on conflict do nothing;
insert into public.time_priorities (user_id, id, name, value)
select u, 'high', 'Wysoki', 9
from unnest(array['00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2']::uuid[]) u
on conflict do nothing;

insert into public.time_templates (user_id, id, title, category_id, priority_id, at)
values ('00000000-0000-0000-0000-0000000000a1', 'tpl-1', 'Raport', 'work', 'high', '09:00');

select throws_ok(
  $$insert into public.time_templates (user_id, id, title, category_id, priority_id)
    values ('00000000-0000-0000-0000-0000000000a1', 'tpl-2', 'Raport', 'nope', 'high')$$,
  '23503', null, 'a template needs an existing category');
select throws_ok(
  $$insert into public.time_templates (user_id, id, title, description, category_id, priority_id)
    values ('00000000-0000-0000-0000-0000000000a1', 'tpl-3', 'Raport', '', 'work', 'high')$$,
  '23514', null, 'a description is null or non-empty');
select throws_ok(
  $$delete from public.time_categories
    where user_id = '00000000-0000-0000-0000-0000000000a1' and id = 'work'$$,
  '23503', null, 'a category used by a template stays');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2"}', true);
select is((select count(*)::int from public.time_templates), 0,
  'another owner sees no templates');
select throws_ok(
  $$insert into public.time_templates (user_id, id, title, category_id, priority_id)
    values ('00000000-0000-0000-0000-0000000000a1', 'tpl-4', 'Cudzy', 'work', 'high')$$,
  '42501', null, 'cannot write a template for someone else');

select * from finish();
rollback;
