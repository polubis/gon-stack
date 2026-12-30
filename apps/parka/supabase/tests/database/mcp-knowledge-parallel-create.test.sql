-- Parallel creation safety (VYB-1443): topic creation queues on its catalog and
-- lessons take tags by name whatever their case, order or repetition. The race
-- itself needs several connections: `knowledge-parallel-create.spec.ts`.
-- Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
create extension if not exists pgrowlocks with schema extensions;
select plan(6);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test');

insert into public.mcp_tokens (id, user_id, name, token_hash, token_hint, token_tail)
values
  ('0b9a4a52-1111-4111-8111-111111111111', '00000000-0000-0000-0000-0000000000a1', 'A',
   encode(sha256(convert_to('secret-token-aaaaaaaaaaaa', 'utf8')), 'hex'), 'abcd', 'wxyz');

insert into public.knowledge_catalogs (user_id, id, name)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c0a1', 'Kurs'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c0a2', 'Inny');

create function pg_temp.topic(p_title text)
returns jsonb language sql as $$
  select public.mcp_create_knowledge_topic(
    'secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000c0a1', p_title);
$$;

create function pg_temp.lesson(p_tags text[])
returns jsonb language sql as $$
  select public.mcp_create_knowledge_lesson(
    'secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000c0a2',
    'L', null, null, p_tags, array['rolka']);
$$;

select is((pg_temp.topic('A')->>'position')::int, 0, 'the first topic starts the catalog');
select is((pg_temp.topic('B')->>'position')::int, 1, 'the next topic goes to the end');

-- One transaction cannot race itself: check the lock that queues the calls.
select ok(
  exists (
    select 1 from extensions.pgrowlocks('public.knowledge_catalogs') l
    join public.knowledge_catalogs c on c.ctid = l.locked_row
    where c.id = '00000000-0000-0000-0000-00000000c0a1'
      and 'For No Key Update' = any (l.modes)),
  'creating a topic locks its catalog until commit');

select is(
  jsonb_array_length(pg_temp.lesson(array['sql', ' SQL ', 'Bazy'])->'topic'->'tagIds'),
  2, 'a name repeated in one call is one tag');
select is(
  jsonb_array_length(pg_temp.lesson(array['bazy', 'Sql'])->'topic'->'tagIds'),
  2, 'existing tags are reused whatever the case and order');
select is(
  (select count(*)::int from public.knowledge_tags
   where user_id = '00000000-0000-0000-0000-0000000000a1'),
  2, 'no second tag of the same name');

select * from finish();
rollback;
