-- Demo course stored by one call (VYB-1470): once per owner, reusing the owner's
-- category and tags, all or nothing. The race itself needs several connections:
-- `knowledge-parallel-create.spec.ts`. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner@parka.test');

insert into public.knowledge_categories (user_id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'BAZY DANYCH');
insert into public.knowledge_tags (user_id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'SQL');

create function pg_temp.demo(p_catalog text, p_body text default 'rolka')
returns jsonb language sql as $$
  select public.knowledge_demo_create(jsonb_build_object(
    'category', jsonb_build_object('name', 'Bazy danych', 'color', '#10b981'),
    'catalog', jsonb_build_object('name', p_catalog, 'description', 'opis'),
    'tags', jsonb_build_array('sql', 'auth'),
    'lessons', jsonb_build_array(
      jsonb_build_object('title', 'A', 'description', '', 'studyDay', '2026-11-17',
        'tags', jsonb_build_array('sql'), 'reels', jsonb_build_array(p_body, 'druga')),
      jsonb_build_object('title', 'B', 'description', '', 'studyDay', '2026-11-18',
        'tags', jsonb_build_array('auth'), 'reels', jsonb_build_array('rolka')))));
$$;

select ok(
  not has_function_privilege('anon', 'public.knowledge_demo_create(jsonb)', 'execute'),
  'a signed-out caller cannot create the course');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$ select pg_temp.demo('Zepsuty', '') $$, '23514', null,
  'a refused reel fails the whole call');
select is(
  (select count(*)::int from public.knowledge_catalogs), 0,
  'and leaves no catalog behind');

create temp table first_run as select pg_temp.demo('Kurs') as result;
create temp table second_run as select pg_temp.demo('Kurs') as result;

select is((select result->>'created' from first_run), 'true', 'the first call creates');
select is((select result->>'created' from second_run), 'false', 'the next call reports');
select is(
  (select result - 'created' from second_run),
  (select result - 'created' from first_run),
  'the same course, topics in order');
select is(
  (select count(*)::int from public.knowledge_categories), 1,
  'the stored category is reused whatever the case');
select is(
  (select count(*)::int from public.knowledge_tags), 2,
  'the stored tag is reused, the missing one created');
select is(
  (select array_agg(r.position order by t.position, r.position)
   from public.knowledge_reels r
   join public.knowledge_topics t on t.user_id = r.user_id and t.id = r.topic_id),
  array[0, 1, 0], 'reels keep their order');
select ok(
  exists (
    select 1 from pg_locks
    where locktype = 'advisory' and pid = pg_backend_pid()),
  'starts of one owner queue until commit');

select * from finish();
rollback;
